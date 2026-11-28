import assert from "node:assert/strict";
import { test } from "node:test";
import { project } from "./engine";
import { formatRate, perSix, resultSentence } from "./format";
import type { MatchDoc, MatchEvent, Player, Setup } from "./types";

const setup: Setup = {
  teamA: "Gulberg",
  teamB: "Model",
  overs: 2,
  ballsPerOver: 6,
  tossWonBy: "a",
  decision: "bat",
  maxBowlerOvers: null,
};

const players: Player[] = [
  { id: "a1", team: "a", name: "Ahmed", phone: "03001111111" },
  { id: "a2", team: "a", name: "Bilal", phone: "03002222222" },
  { id: "a3", team: "a", name: "Kashif", phone: "03003333333" },
  { id: "b1", team: "b", name: "Usman", phone: "03004444444" },
  { id: "b2", team: "b", name: "Hassan", phone: "03005555555" },
  { id: "b3", team: "b", name: "Daniyal", phone: "03006666666" },
];

function match(events: MatchEvent[], patch?: Partial<Setup>, squad = players): MatchDoc {
  return {
    id: "m",
    createdAt: 0,
    setup: { ...setup, ...patch },
    players: squad,
    events,
    step: "lineup",
  };
}

function start(innings: 1 | 2, striker: string, non: string, bowler: string): MatchEvent {
  return { type: "start", innings, strikerId: striker, nonStrikerId: non, bowlerId: bowler };
}

function ball(partial: Partial<Extract<MatchEvent, { type: "ball" }>> & Pick<Extract<MatchEvent, { type: "ball" }>, "runs">): MatchEvent {
  return { type: "ball", innings: 1, ...partial };
}

test("six dots is a maiden and the strike changes", () => {
  const view = project(
    match([
      start(1, "a1", "a2", "b1"),
      ...Array.from({ length: 6 }, () => ball({ runs: 0 })),
    ]),
  );
  const inn = view.innings1!;
  assert.equal(inn.runs, 0);
  assert.equal(inn.legalBalls, 6);
  assert.equal(inn.needsBowler, true);
  assert.equal(inn.bowlers[0].maidens, 1);
  assert.equal(inn.bowlers[0].balls, 6);
  assert.equal(inn.bowlers[0].runs, 0);
  assert.equal(inn.strikerId, "a2");
  assert.equal(inn.nonStrikerId, "a1");
  assert.equal(inn.lastBowlerId, "b1");
  assert.equal(view.phase, "live");
});

test("byes do not count against the bowler, so the over can still be a maiden", () => {
  const view = project(
    match([
      start(1, "a1", "a2", "b1"),
      ...Array.from({ length: 5 }, () => ball({ runs: 0 })),
      ball({ runs: 1, extra: "bye" }),
    ]),
  );
  const inn = view.innings1!;
  assert.equal(inn.runs, 1);
  assert.equal(inn.extras.bye, 1);
  assert.equal(inn.batters[0].runs, 0);
  assert.equal(inn.batters[0].balls, 6);
  assert.equal(inn.bowlers[0].runs, 0);
  assert.equal(inn.bowlers[0].maidens, 1);
  assert.equal(inn.strikerId, "a1");
});

test("a single off the last ball puts the same batter on strike next over", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 5; i += 1) events.push(ball({ runs: 0 }));
  events.push(ball({ runs: 1 }));
  const inn = project(match(events)).innings1!;
  assert.equal(inn.strikerId, "a1");
  assert.equal(inn.nonStrikerId, "a2");
  assert.equal(inn.needsBowler, true);
});

test("a wicket on the last ball brings the new batter to the non-striker end", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 5; i += 1) events.push(ball({ runs: 0 }));
  events.push(
    ball({
      runs: 0,
      wicket: { kind: "bowled", outId: "a1" },
      incomingId: "a3",
    }),
  );
  const inn = project(match(events)).innings1!;
  assert.equal(inn.wickets, 1);
  assert.equal(inn.strikerId, "a2");
  assert.equal(inn.nonStrikerId, "a3");
  assert.equal(inn.batters.find((batter) => batter.id === "a1")?.dismissal?.kind, "bowled");
  assert.equal(inn.bowlers[0].wickets, 1);
  assert.equal(inn.fow[0].runs, 0);
  assert.equal(inn.fow[0].legalBalls, 6);
});

test("the new batter does not come in when the last ball of the innings is a wicket", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 5; i += 1) events.push(ball({ runs: 0 }));
  events.push(
    ball({
      runs: 0,
      wicket: { kind: "bowled", outId: "a1" },
      incomingId: "a3",
    }),
  );
  const view = project(match(events, { overs: 1 }));
  const inn = view.innings1!;
  assert.equal(inn.complete, true);
  assert.equal(inn.reason, "overs");
  assert.equal(inn.didNotBat.includes("a3"), true);
  assert.equal(view.phase, "break");
});

test("run out after a single replaces the dismissed batter at the end they finished", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({
        runs: 1,
        wicket: { kind: "runout", outId: "a1", fielderId: "b2" },
        incomingId: "a3",
      }),
    ]),
  ).innings1!;
  assert.equal(inn.strikerId, "a2");
  assert.equal(inn.nonStrikerId, "a3");
  assert.equal(inn.bowlers[0].wickets, 0);
  assert.equal(inn.wickets, 1);
  assert.equal(inn.runs, 1);
  assert.equal(inn.batters.find((batter) => batter.id === "a1")?.runs, 1);
});

test("wide adds one, does not count as a ball, and does not change strike", () => {
  const inn = project(
    match([start(1, "a1", "a2", "b1"), ball({ runs: 0, extra: "wide" })]),
  ).innings1!;
  assert.equal(inn.runs, 1);
  assert.equal(inn.legalBalls, 0);
  assert.equal(inn.extras.wide, 1);
  assert.equal(inn.strikerId, "a1");
  assert.equal(inn.batters[0].balls, 0);
  assert.equal(inn.bowlers[0].runs, 1);
  assert.equal(inn.bowlers[0].balls, 0);
  assert.equal(inn.crr, null);
  assert.equal(inn.partnership.runs, 1);
  assert.equal(inn.thisOver[0].label, "wd");
});

test("runs taken on a wide do change strike", () => {
  const inn = project(
    match([start(1, "a1", "a2", "b1"), ball({ runs: 1, extra: "wide" })]),
  ).innings1!;
  assert.equal(inn.runs, 2);
  assert.equal(inn.extras.wide, 2);
  assert.equal(inn.strikerId, "a2");
  assert.equal(inn.thisOver[0].label, "wd+1");
});

test("a no-ball four is 5 to the team, 4 to the batter, and the next ball is a free hit", () => {
  const inn = project(
    match([start(1, "a1", "a2", "b1"), ball({ runs: 4, extra: "noball" })]),
  ).innings1!;
  assert.equal(inn.runs, 5);
  assert.equal(inn.legalBalls, 0);
  assert.equal(inn.extras.noBall, 1);
  assert.equal(inn.batters[0].runs, 4);
  assert.equal(inn.batters[0].balls, 1);
  assert.equal(inn.batters[0].fours, 1);
  assert.equal(inn.bowlers[0].runs, 5);
  assert.equal(inn.bowlers[0].balls, 0);
  assert.equal(inn.freeHit, true);
  assert.equal(inn.thisOver[0].label, "nb+4");
});

test("a free hit survives a wide and ignores every wicket except run out", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({ runs: 0, extra: "noball" }),
      ball({ runs: 0, extra: "wide" }),
      ball({ runs: 0, wicket: { kind: "bowled", outId: "a1" } }),
    ]),
  ).innings1!;
  assert.equal(inn.freeHit, false);
  assert.equal(inn.wickets, 0);
  assert.equal(inn.legalBalls, 1);
  assert.equal(inn.runs, 2);
  assert.equal(inn.batters[0].status, "batting");
});

test("a catch cancels the runs and credits the bowler", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({
        runs: 4,
        wicket: { kind: "caught", outId: "a1", fielderId: "b2" },
        incomingId: "a3",
      }),
    ]),
  ).innings1!;
  assert.equal(inn.runs, 0);
  assert.equal(inn.batters[0].runs, 0);
  assert.equal(inn.batters[0].fours, 0);
  assert.equal(inn.batters[0].balls, 1);
  assert.equal(inn.bowlers[0].wickets, 1);
  assert.equal(inn.bowlers[0].runs, 0);
});

test("caught and bowled is credited when the bowler takes it", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({
        runs: 0,
        wicket: { kind: "caught", outId: "a1", fielderId: "b1" },
        incomingId: "a3",
      }),
    ]),
  ).innings1!;
  const out = inn.batters.find((batter) => batter.id === "a1");
  assert.equal(out?.dismissal?.bowlerId, "b1");
  assert.equal(out?.dismissal?.fielderId, "b1");
});

test("stumped off a wide is out, and the batter did not face a ball", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({
        runs: 0,
        extra: "wide",
        wicket: { kind: "stumped", outId: "a1", fielderId: "b2" },
        incomingId: "a3",
      }),
    ]),
  ).innings1!;
  assert.equal(inn.wickets, 1);
  assert.equal(inn.legalBalls, 0);
  assert.equal(inn.runs, 1);
  assert.equal(inn.batters[0].balls, 0);
  assert.equal(inn.bowlers[0].wickets, 1);
  assert.equal(inn.freeHit, false);
});

test("batter runs plus extras equal the team total, and bowler runs exclude byes", () => {
  const inn = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({ runs: 4 }),
      ball({ runs: 0, extra: "wide" }),
      ball({ runs: 4, extra: "noball" }),
      ball({ runs: 1, extra: "bye" }),
      ball({ runs: 2, extra: "legbye" }),
      ball({ runs: 1 }),
      ball({ runs: 0, wicket: { kind: "bowled", outId: "a1" }, incomingId: "a3" }),
    ]),
  ).innings1!;
  const batRuns = inn.batters.reduce((sum, batter) => sum + batter.runs, 0);
  assert.equal(batRuns + inn.extras.total, inn.runs);
  const bowlerRuns = inn.bowlers.reduce((sum, bowler) => sum + bowler.runs, 0);
  assert.equal(bowlerRuns + inn.extras.bye + inn.extras.legBye, inn.runs);
  assert.equal(inn.runs, 14);
  assert.equal(inn.legalBalls, 5);
  assert.equal(formatRate(inn.crr), "16.80");
});

test("required rate is runs needed times 6 over balls left", () => {
  assert.equal(formatRate(perSix(21, 9)), "14.00");
  assert.equal(formatRate(perSix(48, 18)), "16.00");
  assert.equal(formatRate(perSix(11, 9)), "7.33");

  const first: MatchEvent[] = [start(1, "a1", "a2", "b1"), ball({ runs: 4 }), { type: "declare", innings: 1 }];
  const chase: MatchEvent[] = [
    ...first,
    start(2, "b1", "b2", "a1"),
    { type: "ball", innings: 2, runs: 1 },
    { type: "ball", innings: 2, runs: 2 },
  ];
  const view = project(match(chase, { overs: 2 }));
  const inn = view.innings2!;
  assert.equal(inn.target, 5);
  assert.equal(inn.needed, 2);
  assert.equal(inn.ballsLeft, 10);
  assert.equal(formatRate(inn.rrr), "1.20");
  assert.equal(formatRate(inn.crr), "9.00");
});

test("a 5-ball over ends on the fifth legal ball and the rate still uses six", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  events.push(ball({ runs: 4 }), ball({ runs: 6 }));
  for (let i = 0; i < 3; i += 1) events.push(ball({ runs: 0 }));
  const inn = project(match(events, { ballsPerOver: 5, overs: 2 })).innings1!;
  assert.equal(inn.legalBalls, 5);
  assert.equal(inn.needsBowler, true);
  assert.equal(inn.runs, 10);
  assert.equal(formatRate(inn.crr), "12.00");
});

test("chase won by wickets quotes the balls still left", () => {
  const events: MatchEvent[] = [
    start(1, "a1", "a2", "b1"),
    ball({ runs: 6 }),
    { type: "declare", innings: 1 },
    start(2, "b1", "b2", "a1"),
    { type: "ball", innings: 2, runs: 6 },
    { type: "ball", innings: 2, runs: 4 },
  ];
  const view = project(match(events, { overs: 2, wickets: 2 }));
  assert.equal(view.phase, "result");
  assert.equal(view.result?.by, "wickets");
  assert.equal(view.result?.margin, 2);
  assert.equal(view.result?.ballsLeft, 10);
  assert.equal(
    resultSentence(view.innings2 ? { ...setup, overs: 2 } : setup, view.result!),
    "Model won by 2 wickets with 10 balls remaining",
  );
});

test("defending side wins by runs, and a level score is a tie", () => {
  const lost = project(
    match(
      [
        start(1, "a1", "a2", "b1"),
        ball({ runs: 6 }),
        { type: "declare", innings: 1 },
        start(2, "b1", "b2", "a1"),
        ball({ innings: 2, runs: 0, wicket: { kind: "bowled", outId: "b1" } }),
      ],
      { overs: 1, wickets: 1 },
      players.filter((player) => ["a1", "a2", "b1", "b2"].includes(player.id)),
    ),
  );
  assert.equal(lost.result?.by, "runs");
  assert.equal(lost.result?.margin, 6);
  assert.equal(resultSentence(lost.innings1 ? { ...setup, overs: 1 } : setup, lost.result!), "Gulberg won by 6 runs");

  const tied = project(
    match([
      start(1, "a1", "a2", "b1"),
      ball({ runs: 6 }),
      { type: "declare", innings: 1 },
      start(2, "b1", "b2", "a1"),
      { type: "ball", innings: 2, runs: 6 },
      { type: "declare", innings: 2 },
    ]),
  );
  assert.equal(tied.result?.by, "tie");
  assert.equal(resultSentence(setup, tied.result!), "Match tied");
});

test("a wicket with no named batter waits for the next name", () => {
  const squad = players.filter((player) => ["a1", "a2", "b1", "b2"].includes(player.id));
  const view = project(
    match(
      [
        start(1, "a1", "a2", "b1"),
        ball({ runs: 0, wicket: { kind: "lbw", outId: "a1" } }),
      ],
      { overs: 6, wickets: 10 },
      squad,
    ),
  );
  assert.equal(view.innings1?.complete, false);
  assert.equal(view.innings1?.needsBatter?.end, "striker");
  assert.equal(view.phase, "live");
});

test("the innings closes when the wicket limit is reached", () => {
  const squad = players.filter((player) => ["a1", "a2", "b1", "b2"].includes(player.id));
  const view = project(
    match(
      [
        start(1, "a1", "a2", "b1"),
        ball({ runs: 0, wicket: { kind: "lbw", outId: "a1" } }),
      ],
      { overs: 6, wickets: 1 },
      squad,
    ),
  );
  assert.equal(view.innings1?.complete, true);
  assert.equal(view.innings1?.reason, "allout");
  assert.equal(view.innings1?.wickets, 1);
  assert.equal(view.phase, "break");
});

test("the same bowler cannot bowl the next over, and a cap is enforced", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 6; i += 1) events.push(ball({ runs: 0 }));
  events.push({ type: "bowler", innings: 1, bowlerId: "b1" });
  const blocked = project(match(events)).innings1!;
  assert.equal(blocked.needsBowler, true);
  assert.equal(blocked.bowlerId, null);

  events.push({ type: "bowler", innings: 1, bowlerId: "b2" });
  const allowed = project(match(events)).innings1!;
  assert.equal(allowed.needsBowler, false);
  assert.equal(allowed.bowlerId, "b2");

  const cappedEvents: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 6; i += 1) cappedEvents.push(ball({ runs: 0 }));
  cappedEvents.push({ type: "bowler", innings: 1, bowlerId: "b2" });
  for (let i = 0; i < 6; i += 1) cappedEvents.push(ball({ runs: 1 }));
  const finished = project(match(cappedEvents, { overs: 5 })).innings1!;
  assert.equal(finished.needsBowler, true);
  assert.equal(finished.limitBowlerId, "b2");
  cappedEvents.push({ type: "bowler", innings: 1, bowlerId: "b2" });
  const capped = project(match(cappedEvents, { overs: 5 })).innings1!;
  assert.equal(capped.needsBowler, true);
  assert.equal(capped.bowlers.find((bowler) => bowler.id === "b2")?.balls, 6);

  const spare: MatchEvent[] = [start(1, "a1", "a2", "b1")];
  for (let i = 0; i < 6; i += 1) spare.push(ball({ runs: 0 }));
  spare.push({ type: "bowler", innings: 1, bowlerId: "b2" });
  for (let i = 0; i < 6; i += 1) spare.push(ball({ runs: 0 }));
  spare.push({ type: "bowler", innings: 1, bowlerId: "b1" });
  const secondSpell = project(match(spare, { overs: 6 })).innings1!;
  assert.equal(secondSpell.needsBowler, false);
  assert.equal(secondSpell.bowlerId, "b1");
  assert.equal(secondSpell.limitBowlerId, null);
});

test("a typed first innings opens the chase", () => {
  const given = { givenFirst: { runs: 40, wickets: 3, legalBalls: 12 } };
  const parked = project(match([], given));
  assert.equal(parked.phase, "break");
  assert.equal(parked.innings1?.runs, 40);
  assert.equal(parked.innings1?.wickets, 3);
  assert.equal(parked.innings1?.complete, true);
  assert.equal(parked.innings1?.reason, "given");
  const chase = project(match([start(2, "b1", "b2", "a1")], given));
  assert.equal(chase.phase, "live");
  assert.equal(chase.current, 2);
  assert.equal(chase.innings2?.target, 41);
  assert.equal(chase.innings2?.needed, 41);
});

test("undo is just the innings without the last ball", () => {
  const events: MatchEvent[] = [start(1, "a1", "a2", "b1"), ball({ runs: 4 }), ball({ runs: 6 })];
  const before = project(match(events.slice(0, -1))).innings1!;
  assert.equal(before.runs, 4);
  assert.equal(before.batters[0].sixes, 0);
  assert.equal(project(match(events)).innings1?.runs, 10);
});
