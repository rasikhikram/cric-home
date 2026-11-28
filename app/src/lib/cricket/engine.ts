import { battingFirst, otherTeam, perSix } from "./format";
import type {
  BatterEnd,
  BatterStatus,
  BowlerView,
  CompleteReason,
  Dismissal,
  ExtraKind,
  Fow,
  InningsView,
  MatchDoc,
  MatchEvent,
  MatchView,
  Result,
  TeamId,
  Token,
  TokenKind,
  WicketKind,
} from "./types";

type BatterRec = {
  id: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  status: BatterStatus;
  dismissal: Dismissal | null;
  order: number;
};

type BowlerRec = {
  id: string;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
  order: number;
};

type Ctx = {
  per: number;
  maxBalls: number;
  target: number | null;
  bowlingIds: Set<string>;
  batters: Map<string, BatterRec>;
  bowlers: Map<string, BowlerRec>;
  nextOrder: number;
  nextBowler: number;
  strikerId: string | null;
  nonStrikerId: string | null;
  bowlerId: string | null;
  lastBowlerId: string | null;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: InningsView["extras"];
  partnership: { runs: number; balls: number };
  fow: Fow[];
  thisOver: Token[];
  previousOvers: Token[][];
  overBowlerIds: Set<string>;
  overBowlerRuns: number;
  freeHit: boolean;
  needsBowler: boolean;
  needsBatter: { end: BatterEnd; stayingId: string } | null;
  complete: boolean;
  reason: CompleteReason | null;
  started: boolean;
  maxWickets: number;
};

const BOWLER_WICKETS = new Set<WicketKind>([
  "bowled",
  "caught",
  "lbw",
  "stumped",
  "hitwicket",
]);

function wicketAllowed(
  kind: WicketKind,
  extra: ExtraKind | undefined,
  freeHit: boolean,
) {
  if (freeHit || extra === "noball") return kind === "runout";
  if (extra === "wide") {
    return kind === "stumped" || kind === "hitwicket" || kind === "runout";
  }
  if (extra === "bye" || extra === "legbye") return kind === "runout";
  return true;
}

function ensureBatter(ctx: Ctx, id: string) {
  let rec = ctx.batters.get(id);
  if (!rec) {
    rec = {
      id,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      status: "yet",
      dismissal: null,
      order: 0,
    };
    ctx.batters.set(id, rec);
  }
  return rec;
}

function ensureBowler(ctx: Ctx, id: string) {
  let rec = ctx.bowlers.get(id);
  if (!rec) {
    ctx.nextBowler += 1;
    rec = {
      id,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      order: ctx.nextBowler,
    };
    ctx.bowlers.set(id, rec);
  }
  return rec;
}

function waitingIds(ctx: Ctx, exceptId?: string) {
  return [...ctx.batters.values()]
    .filter(
      (batter) =>
        batter.id !== exceptId &&
        (batter.status === "yet" || batter.status === "hurt"),
    )
    .map((batter) => batter.id);
}

function sendIn(ctx: Ctx, id: string) {
  const batter = ensureBatter(ctx, id);
  if (batter.status === "out") return false;
  batter.status = "batting";
  batter.dismissal = null;
  if (batter.order === 0) {
    ctx.nextOrder += 1;
    batter.order = ctx.nextOrder;
  }
  return true;
}

function swapEnds(ctx: Ctx) {
  const striker = ctx.strikerId;
  ctx.strikerId = ctx.nonStrikerId;
  ctx.nonStrikerId = striker;
  if (ctx.needsBatter) {
    ctx.needsBatter = {
      ...ctx.needsBatter,
      end: ctx.needsBatter.end === "striker" ? "non" : "striker",
    };
  }
}

function clearEnd(ctx: Ctx, end: BatterEnd) {
  if (end === "striker") ctx.strikerId = null;
  else ctx.nonStrikerId = null;
}

function endOf(ctx: Ctx, id: string): BatterEnd | null {
  if (ctx.strikerId === id) return "striker";
  if (ctx.nonStrikerId === id) return "non";
  return null;
}

function dismiss(ctx: Ctx, outId: string, dismissal: Dismissal) {
  const batter = ensureBatter(ctx, outId);
  batter.status = "out";
  batter.dismissal = dismissal;
  ctx.wickets += 1;
  ctx.fow.push({
    wickets: ctx.wickets,
    runs: ctx.runs,
    batterId: outId,
    legalBalls: ctx.legalBalls,
  });
  if (dismissal.kind !== "runout" && dismissal.kind !== "retired" && dismissal.bowlerId) {
    ensureBowler(ctx, dismissal.bowlerId).wickets += 1;
  }
  ctx.partnership = { runs: 0, balls: 0 };
}

function fillOrWait(
  ctx: Ctx,
  end: BatterEnd,
  incomingId: string | undefined,
  exceptId?: string,
) {
  const waiting = waitingIds(ctx, exceptId);
  const stayingId = end === "striker" ? ctx.nonStrikerId : ctx.strikerId;
  if (ctx.wickets >= ctx.maxWickets) {
    clearEnd(ctx, end);
    ctx.complete = true;
    ctx.reason = "allout";
    ctx.needsBatter = null;
    return;
  }
  if (incomingId && waiting.includes(incomingId) && sendIn(ctx, incomingId)) {
    if (end === "striker") ctx.strikerId = incomingId;
    else ctx.nonStrikerId = incomingId;
    ctx.needsBatter = null;
    return;
  }
  clearEnd(ctx, end);
  ctx.needsBatter = { end, stayingId: stayingId ?? "" };
}

function creditMaiden(ctx: Ctx) {
  if (ctx.overBowlerIds.size !== 1 || ctx.overBowlerRuns !== 0) return;
  const [id] = ctx.overBowlerIds;
  ensureBowler(ctx, id).maidens += 1;
}

function closeOver(ctx: Ctx) {
  creditMaiden(ctx);
  ctx.previousOvers.push(ctx.thisOver);
  ctx.thisOver = [];
  ctx.lastBowlerId = ctx.bowlerId;
  ctx.overBowlerIds = new Set();
  ctx.overBowlerRuns = 0;
}

/** One-fifth of the innings. Spare overs (when the total is not a multiple of 5) go one each to that many bowlers. */
export function bowlerQuota(totalOvers: number) {
  const overs = Math.max(0, Math.floor(totalOvers));
  return { base: Math.floor(overs / 5), extraSlots: overs % 5 };
}

/** A part-over counts as a full over against the bowler's limit. */
export function oversCharged(balls: number, ballsPerOver: number) {
  const per = Math.max(1, ballsPerOver);
  if (balls <= 0) return 0;
  return Math.ceil(balls / per);
}

export function bowlerIsCapped(
  bowlers: { id: string; balls: number }[],
  bowlerId: string,
  totalOvers: number,
  ballsPerOver: number,
) {
  const { base, extraSlots } = bowlerQuota(totalOvers);
  const charged = oversCharged(bowlers.find((bowler) => bowler.id === bowlerId)?.balls ?? 0, ballsPerOver);
  if (charged < base) return false;
  if (charged > base) return true;
  const usedExtras = bowlers.filter((bowler) => oversCharged(bowler.balls, ballsPerOver) > base).length;
  return usedExtras >= extraSlots;
}

function capped(ctx: Ctx, bowlerId: string) {
  return bowlerIsCapped([...ctx.bowlers.values()], bowlerId, ctx.maxBalls / ctx.per, ctx.per);
}

function tokenFor(input: {
  extra?: ExtraKind;
  bat: number;
  wide: number;
  bye: number;
  legBye: number;
  wicket: boolean;
  total: number;
}): Token {
  const { extra, bat, wide, bye, legBye, wicket, total } = input;
  let label = "·";
  let kind: TokenKind = "dot";
  if (extra === "wide") {
    const taken = Math.max(0, wide - 1);
    label = taken > 0 ? `wd+${taken}` : "wd";
    kind = "wide";
  } else if (extra === "noball") {
    if (bat > 0) label = `nb+${bat}`;
    else if (bye > 0) label = `nb+${bye}b`;
    else if (legBye > 0) label = `nb+${legBye}lb`;
    else label = "nb";
    kind = "noball";
  } else if (extra === "bye") {
    label = `${bye}b`;
    kind = "bye";
  } else if (extra === "legbye") {
    label = `${legBye}lb`;
    kind = "legbye";
  } else if (bat === 4) {
    label = "4";
    kind = "four";
  } else if (bat === 6) {
    label = "6";
    kind = "six";
  } else if (bat > 0) {
    label = String(bat);
    kind = "run";
  }
  if (wicket) {
    label = label === "·" ? "W" : `${label} W`;
    kind = "wicket";
  }
  return { label, kind, runs: total };
}

function applyBall(ctx: Ctx, event: Extract<MatchEvent, { type: "ball" }>) {
  if (ctx.complete || !ctx.started || ctx.needsBowler || ctx.needsBatter) return;
  if (!ctx.strikerId || !ctx.bowlerId) return;

  const extra = event.extra;
  const runs = Math.max(0, Math.min(12, Math.floor(event.runs)));
  const freeHit = ctx.freeHit;
  const legal = extra !== "wide" && extra !== "noball";
  let wicket = event.wicket;
  if (wicket && !wicketAllowed(wicket.kind, extra, freeHit)) wicket = undefined;

  let bat = 0;
  let wide = 0;
  let noBall = 0;
  let bye = 0;
  let legBye = 0;
  let bowlerCharge = 0;
  let swapRuns = 0;
  let faced = 0;

  if (extra === "wide") {
    wide = 1 + runs;
    bowlerCharge = wide;
    swapRuns = runs;
  } else if (extra === "noball") {
    noBall = 1;
    if (event.byeOrLeg === "bye") {
      bye = runs;
      bowlerCharge = 1;
    } else if (event.byeOrLeg === "legbye") {
      legBye = runs;
      bowlerCharge = 1;
    } else {
      bat = runs;
      bowlerCharge = 1 + runs;
    }
    swapRuns = runs;
    faced = 1;
  } else if (extra === "bye") {
    bye = runs;
    swapRuns = runs;
    faced = 1;
  } else if (extra === "legbye") {
    legBye = runs;
    swapRuns = runs;
    faced = 1;
  } else {
    bat = runs;
    bowlerCharge = runs;
    swapRuns = runs;
    faced = 1;
  }

  if (wicket?.kind === "caught") {
    bat = 0;
    bowlerCharge = 0;
    swapRuns = 0;
  }

  const total = bat + wide + noBall + bye + legBye;
  const willWin = ctx.target != null && ctx.runs + total >= ctx.target;
  if (willWin) wicket = undefined;

  ctx.runs += total;
  ctx.extras.wide += wide;
  ctx.extras.noBall += noBall;
  ctx.extras.bye += bye;
  ctx.extras.legBye += legBye;
  ctx.extras.total += wide + noBall + bye + legBye;

  const striker = ensureBatter(ctx, ctx.strikerId);
  striker.runs += bat;
  striker.balls += faced;
  if (bat === 4) striker.fours += 1;
  if (bat === 6) striker.sixes += 1;

  const bowler = ensureBowler(ctx, ctx.bowlerId);
  bowler.runs += bowlerCharge;
  if (legal) {
    bowler.balls += 1;
    ctx.legalBalls += 1;
  }

  ctx.partnership.runs += total;
  if (extra !== "wide") ctx.partnership.balls += 1;
  ctx.overBowlerIds.add(ctx.bowlerId);
  ctx.overBowlerRuns += bowlerCharge;
  ctx.thisOver.push(
    tokenFor({
      extra,
      bat,
      wide,
      bye,
      legBye,
      wicket: Boolean(wicket),
      total,
    }),
  );

  if (extra === "noball") ctx.freeHit = true;
  else if (extra !== "wide") ctx.freeHit = false;

  if (wicket && ctx.bowlerId) {
    if (swapRuns % 2 === 1) swapEnds(ctx);
    const outId =
      wicket.kind === "runout" &&
      (wicket.outId === ctx.strikerId || wicket.outId === ctx.nonStrikerId)
        ? wicket.outId
        : ctx.strikerId;
    const end = endOf(ctx, outId!);
    if (end && outId) {
      const dismissal: Dismissal = {
        kind: wicket.kind,
        bowlerId: wicket.kind === "runout" ? undefined : ctx.bowlerId,
        fielderId: wicket.fielderId,
      };
      dismiss(ctx, outId, dismissal);
      const oversDone = legal && ctx.legalBalls >= ctx.maxBalls;
      const allOut = ctx.wickets >= ctx.maxWickets;
      if (allOut || oversDone) {
        clearEnd(ctx, end);
        ctx.complete = true;
        ctx.reason = allOut ? "allout" : "overs";
        ctx.needsBatter = null;
      } else {
        fillOrWait(ctx, end, event.incomingId);
      }
    }
  } else if (swapRuns % 2 === 1) {
    swapEnds(ctx);
  }

  const overDone = legal && ctx.legalBalls > 0 && ctx.legalBalls % ctx.per === 0;
  if (overDone) closeOver(ctx);

  if (willWin) {
    ctx.complete = true;
    ctx.reason = "target";
    ctx.freeHit = false;
    ctx.needsBatter = null;
    ctx.needsBowler = false;
    return;
  }

  if (ctx.complete) {
    ctx.needsBowler = false;
    ctx.needsBatter = null;
    return;
  }

  if (legal && ctx.legalBalls >= ctx.maxBalls) {
    ctx.complete = true;
    ctx.reason = "overs";
    ctx.needsBowler = false;
    return;
  }

  if (overDone) {
    swapEnds(ctx);
    ctx.bowlerId = null;
    ctx.needsBowler = true;
  }
}

function applyStart(ctx: Ctx, event: Extract<MatchEvent, { type: "start" }>) {
  if (ctx.started || ctx.complete) return;
  const striker = ctx.batters.get(event.strikerId);
  const nonStriker = ctx.batters.get(event.nonStrikerId);
  if (!striker || !nonStriker || striker.id === nonStriker.id) return;
  if (!ctx.bowlingIds.has(event.bowlerId)) return;
  if (!sendIn(ctx, event.strikerId) || !sendIn(ctx, event.nonStrikerId)) return;
  ctx.strikerId = event.strikerId;
  ctx.nonStrikerId = event.nonStrikerId;
  ctx.bowlerId = event.bowlerId;
  ensureBowler(ctx, event.bowlerId);
  ctx.started = true;
}

function applyBowler(ctx: Ctx, bowlerId: string) {
  if (!ctx.started || ctx.complete || ctx.needsBatter) return;
  if (!ctx.bowlingIds.has(bowlerId)) return;
  if (capped(ctx, bowlerId)) return;
  if (bowlerId === ctx.lastBowlerId) return;
  if (!ctx.needsBowler && bowlerId === ctx.bowlerId) return;
  ctx.bowlerId = bowlerId;
  ctx.needsBowler = false;
  ensureBowler(ctx, bowlerId);
}

function applyBatter(ctx: Ctx, playerId: string) {
  if (!ctx.needsBatter || ctx.complete) return;
  const end = ctx.needsBatter.end;
  if (!waitingIds(ctx).includes(playerId) || !sendIn(ctx, playerId)) return;
  if (end === "striker") ctx.strikerId = playerId;
  else ctx.nonStrikerId = playerId;
  ctx.needsBatter = null;
  ctx.partnership = { runs: 0, balls: 0 };
}

function applyRetire(ctx: Ctx, event: Extract<MatchEvent, { type: "retire" }>) {
  if (!ctx.started || ctx.complete || ctx.needsBatter) return;
  const end = endOf(ctx, event.playerId);
  if (!end) return;
  const batter = ensureBatter(ctx, event.playerId);
  if (event.hurt) {
    batter.status = "hurt";
    batter.dismissal = null;
    ctx.partnership = { runs: 0, balls: 0 };
    const oversStillGoing = ctx.legalBalls < ctx.maxBalls;
    if (!oversStillGoing) {
      clearEnd(ctx, end);
      ctx.complete = true;
      ctx.reason = "declared";
      ctx.needsBowler = false;
      return;
    }
    fillOrWait(ctx, end, event.incomingId, event.playerId);
    return;
  }
  dismiss(ctx, event.playerId, { kind: "retired" });
  const oversDone = ctx.legalBalls >= ctx.maxBalls;
  const allOut = ctx.wickets >= ctx.maxWickets;
  if (allOut || oversDone) {
    clearEnd(ctx, end);
    ctx.complete = true;
    ctx.reason = allOut ? "allout" : "overs";
    ctx.needsBatter = null;
    return;
  }
  fillOrWait(ctx, end, event.incomingId);
}

function applyEvent(ctx: Ctx, event: MatchEvent) {
  switch (event.type) {
    case "start":
      applyStart(ctx, event);
      break;
    case "ball":
      applyBall(ctx, event);
      break;
    case "swap":
      if (ctx.strikerId && ctx.nonStrikerId && !ctx.needsBatter) swapEnds(ctx);
      break;
    case "bowler":
      applyBowler(ctx, event.bowlerId);
      break;
    case "batter":
      applyBatter(ctx, event.playerId);
      break;
    case "retire":
      applyRetire(ctx, event);
      break;
    case "declare":
      if (!ctx.started || ctx.complete) return;
      ctx.complete = true;
      ctx.reason = "declared";
      ctx.needsBatter = null;
      ctx.needsBowler = false;
      break;
  }
}

function reduceInnings(
  doc: MatchDoc,
  index: 1 | 2,
  battingTeam: TeamId,
  target: number | null,
): InningsView | null {
  const started = doc.events.some(
    (event) => event.type === "start" && event.innings === index,
  );
  if (!started) return null;

  const per = Math.max(1, doc.setup.ballsPerOver || 6);
  const maxBalls = Math.max(1, doc.setup.overs) * per;
  const batting = doc.players.filter((player) => player.team === battingTeam);
  const bowlingTeam = otherTeam(battingTeam);
  const batters = new Map<string, BatterRec>();
  for (const player of batting) {
    batters.set(player.id, {
      id: player.id,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      status: "yet",
      dismissal: null,
      order: 0,
    });
  }

  const ctx: Ctx = {
    per,
    maxBalls,
    target,
    bowlingIds: new Set(
      doc.players.filter((player) => player.team === bowlingTeam).map((player) => player.id),
    ),
    batters,
    bowlers: new Map(),
    nextOrder: 0,
    nextBowler: 0,
    strikerId: null,
    nonStrikerId: null,
    bowlerId: null,
    lastBowlerId: null,
    runs: 0,
    wickets: 0,
    legalBalls: 0,
    extras: { wide: 0, noBall: 0, bye: 0, legBye: 0, total: 0 },
    partnership: { runs: 0, balls: 0 },
    fow: [],
    thisOver: [],
    previousOvers: [],
    overBowlerIds: new Set(),
    overBowlerRuns: 0,
    freeHit: false,
    needsBowler: false,
    needsBatter: null,
    complete: false,
    reason: null,
    started: false,
    maxWickets: Math.max(1, doc.setup.wickets && doc.setup.wickets > 0 ? doc.setup.wickets : 10),
  };

  for (const event of doc.events) {
    if (event.innings !== index) continue;
    applyEvent(ctx, event);
  }

  const maxWickets = ctx.maxWickets;
  const ballsLeft = Math.max(0, maxBalls - ctx.legalBalls);
  const needed = target == null ? null : Math.max(0, target - ctx.runs);
  const bowlers: BowlerView[] = [...ctx.bowlers.values()]
    .sort((a, b) => a.order - b.order)
    .map((bowler) => ({
      id: bowler.id,
      balls: bowler.balls,
      maidens: bowler.maidens,
      runs: bowler.runs,
      wickets: bowler.wickets,
    }));

  return {
    index,
    battingTeam,
    bowlingTeam,
    runs: ctx.runs,
    wickets: ctx.wickets,
    legalBalls: ctx.legalBalls,
    extras: ctx.extras,
    batters: [...ctx.batters.values()]
      .filter((batter) => batter.order > 0)
      .sort((a, b) => a.order - b.order)
      .map((batter) => ({
        id: batter.id,
        runs: batter.runs,
        balls: batter.balls,
        fours: batter.fours,
        sixes: batter.sixes,
        status: batter.status,
        dismissal: batter.dismissal,
        onStrike: batter.id === ctx.strikerId && batter.status === "batting",
      })),
    bowlers,
    didNotBat: [...ctx.batters.values()]
      .filter((batter) => batter.status === "yet")
      .map((batter) => batter.id),
    strikerId: ctx.strikerId,
    nonStrikerId: ctx.nonStrikerId,
    bowlerId: ctx.bowlerId,
    partnership: ctx.partnership,
    fow: ctx.fow,
    thisOver: ctx.thisOver,
    previousOvers: ctx.previousOvers,
    freeHit: ctx.freeHit,
    needsBowler: ctx.needsBowler,
    needsBatter: ctx.needsBatter,
    waitingIds: waitingIds(ctx),
    complete: ctx.complete,
    reason: ctx.reason,
    crr: perSix(ctx.runs, ctx.legalBalls),
    rrr: needed == null ? null : perSix(needed, ballsLeft),
    needed,
    ballsLeft,
    wicketsLeft: Math.max(0, maxWickets - ctx.wickets),
    projected:
      ctx.legalBalls > 0 ? Math.round((ctx.runs * maxBalls) / ctx.legalBalls) : null,
    target,
    maxWickets,
    lastBowlerId: ctx.lastBowlerId,
    limitBowlerId: ctx.needsBowler && ctx.lastBowlerId && capped(ctx, ctx.lastBowlerId) ? ctx.lastBowlerId : null,
  };
}

function resultFor(first: InningsView, second: InningsView): Result {
  const target = first.runs + 1;
  if (second.runs >= target) {
    return {
      winner: second.battingTeam,
      by: "wickets",
      margin: Math.max(0, second.maxWickets - second.wickets),
      ballsLeft: second.ballsLeft,
    };
  }
  if (second.runs === first.runs) {
    return { winner: "tie", by: "tie", margin: 0, ballsLeft: second.ballsLeft };
  }
  return {
    winner: first.battingTeam,
    by: "runs",
    margin: first.runs - second.runs,
    ballsLeft: second.ballsLeft,
  };
}

function givenInnings(doc: MatchDoc, battingTeam: TeamId): InningsView | null {
  const given = doc.setup.givenFirst;
  if (!given) return null;
  const per = Math.max(1, doc.setup.ballsPerOver || 6);
  const maxBalls = Math.max(1, doc.setup.overs) * per;
  const maxWickets = Math.max(1, doc.setup.wickets && doc.setup.wickets > 0 ? doc.setup.wickets : 10);
  return {
    index: 1,
    battingTeam,
    bowlingTeam: otherTeam(battingTeam),
    runs: given.runs,
    wickets: given.wickets,
    legalBalls: given.legalBalls,
    extras: { wide: 0, noBall: 0, bye: 0, legBye: 0, total: 0 },
    batters: [],
    bowlers: [],
    didNotBat: [],
    strikerId: null,
    nonStrikerId: null,
    bowlerId: null,
    partnership: { runs: 0, balls: 0 },
    fow: [],
    thisOver: [],
    previousOvers: [],
    freeHit: false,
    needsBowler: false,
    needsBatter: null,
    waitingIds: [],
    complete: true,
    reason: "given",
    crr: perSix(given.runs, given.legalBalls),
    rrr: null,
    needed: null,
    ballsLeft: Math.max(0, maxBalls - given.legalBalls),
    wicketsLeft: Math.max(0, maxWickets - given.wickets),
    projected: null,
    target: null,
    maxWickets,
    lastBowlerId: null,
    limitBowlerId: null,
  };
}

export function project(doc: MatchDoc): MatchView {
  const firstTeam = battingFirst(doc.setup);
  const playedFirst = doc.events.some((event) => event.type === "start" && event.innings === 1);
  const innings1 = !playedFirst && doc.setup.givenFirst ? givenInnings(doc, firstTeam) : reduceInnings(doc, 1, firstTeam, null);
  const innings2 = innings1?.complete
    ? reduceInnings(doc, 2, otherTeam(firstTeam), innings1.runs + 1)
    : null;

  let phase: MatchView["phase"] = "openers-1";
  let current: 1 | 2 | null = null;
  if (!innings1) {
    phase = "openers-1";
  } else if (!innings1.complete) {
    phase = "live";
    current = 1;
  } else if (!innings2) {
    phase = "break";
  } else if (!innings2.complete) {
    phase = "live";
    current = 2;
  } else {
    phase = "result";
  }

  return {
    innings1,
    innings2,
    current,
    phase,
    result:
      innings1 && innings2?.complete ? resultFor(innings1, innings2) : null,
    battingFirst: firstTeam,
  };
}

export function liveInnings(view: MatchView) {
  if (view.phase !== "live") return null;
  return view.current === 2 ? view.innings2 : view.innings1;
}
