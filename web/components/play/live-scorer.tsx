"use client";

import { useEffect, useState } from "react";
import type { ExtraKind, InningsView, MatchDoc, MatchEvent, Player, TeamId, Token, TokenKind, WicketKind } from "@/lib/cricket/types";
import {
  displayName,
  economy,
  figures,
  formatRate,
  formatStrike,
  needLine,
  oversText,
  teamName,
} from "@/lib/cricket/format";
import { updateCurrent } from "@/lib/scorer-store";
import { ScorecardView } from "./scorecard-view";
import { AppFrame, fieldClass, primaryClass, quietClass, Sheet } from "./ui";
import { bowlerIsCapped, project } from "@/lib/cricket/engine";

type SheetName = "wide" | "noball" | "bye" | "legbye" | "wicket" | "more" | "card" | "add" | "retire" | "replace";

const wicketLabels: { kind: WicketKind; label: string }[] = [
  { kind: "bowled", label: "Bowled" },
  { kind: "caught", label: "Caught" },
  { kind: "lbw", label: "LBW" },
  { kind: "hitwicket", label: "Hit wicket" },
  { kind: "stumped", label: "Stumped" },
  { kind: "runout", label: "Run out" },
];

export function LiveScorer({ doc, onHome }: { doc: MatchDoc; onHome: () => void }) {
  const view = project(doc);
  const innings = view.current === 2 ? view.innings2 : view.innings1;
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || sheet || !innings) return;
      if (innings.needsBatter || innings.needsBowler || innings.complete) return;
      const key = event.key.toLowerCase();
      if ("012346".includes(key)) {
        event.preventDefault();
        pushBall(doc, innings.index, { runs: Number(key) });
      } else if (key === "5") {
        event.preventDefault();
        pushBall(doc, innings.index, { runs: 5 });
      } else if (key === "u" || key === "backspace") {
        event.preventDefault();
        undo(doc);
      } else if (key === "s") {
        event.preventDefault();
        push(doc, { type: "swap", innings: innings.index });
      } else if (key === "w") setSheet("wide");
      else if (key === "n") setSheet("noball");
      else if (key === "b") setSheet("bye");
      else if (key === "l") setSheet("legbye");
      else if (key === "k") setSheet("wicket");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doc, innings, sheet]);

  if (!innings || view.phase !== "live") return null;

  const per = doc.setup.ballsPerOver;
  const striker = creaseBatter(innings, doc.players, innings.strikerId);
  const nonStriker = creaseBatter(innings, doc.players, innings.nonStrikerId);
  const bowler = innings.bowlers.find((item) => item.id === innings.bowlerId);
  const overBalls = innings.thisOver.length ? innings.thisOver : (innings.previousOvers.at(-1) ?? []);
  const overLabel = innings.thisOver.length ? "This over" : "Last over";
  const overRuns = (innings.thisOver.length ? innings.thisOver : []).reduce((sum, token) => sum + token.runs, 0);

  return (
    <AppFrame
      onHome={onHome}
      action={
        <button type="button" onClick={() => setSheet("card")} className="text-sm font-medium">
          Scorecard
        </button>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <section className="rounded-[28px] border border-line bg-white p-5">
            <div className="flex items-center justify-between text-xs tracking-[0.16em] text-muted uppercase">
              <span className="truncate">{teamName(doc.setup, innings.battingTeam)}</span>
              <span>{innings.index === 1 ? "1st" : "2nd"}</span>
            </div>
            <div className="mt-2 flex items-end justify-between gap-3">
              <p className="display text-6xl leading-none tabular-nums">
                {innings.runs}/{innings.wickets}
              </p>
              <p className="display text-3xl tabular-nums">{oversText(innings.legalBalls, per)}</p>
            </div>
            {innings.target != null && innings.needed != null ? (
              <div className="mt-4 rounded-2xl bg-[#e7f0ea] px-4 py-3">
                <p className="display text-2xl leading-tight">{needLine(innings.needed, innings.ballsLeft)}</p>
                <p className="mt-1 text-sm">
                  RRR {formatRate(innings.rrr)} · CRR {formatRate(innings.crr)} · {innings.wicketsLeft} {innings.wicketsLeft === 1 ? "wicket" : "wickets"} left
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">
                CRR {formatRate(innings.crr)}
                {innings.projected != null ? ` · Projected ${innings.projected}` : ""}
              </p>
            )}
            <div className="mt-4 border-t border-line pt-3">
              <BatterLine name={striker.name} runs={striker.runs} balls={striker.balls} strike />
              <BatterLine name={nonStriker.name} runs={nonStriker.runs} balls={nonStriker.balls} />
              <p className="mt-2 text-sm text-muted">
                Partnership {innings.partnership.runs} ({innings.partnership.balls}) · Extras {innings.extras.total}
              </p>
            </div>
            <div className="mt-3 border-t border-line pt-3">
              {bowler && innings.bowlerId ? (
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium">{displayName(doc.players, innings.bowlerId)}</span>
                  <span className="tabular-nums text-muted">
                    {figures(bowler.balls, bowler.maidens, bowler.runs, bowler.wickets, per)} · {formatRate(economy(bowler.runs, bowler.balls))}
                  </span>
                </div>
              ) : (
                <p className="text-sm text-muted">Choose the next bowler</p>
              )}
              <div className="mt-3 flex items-center gap-2">
                <span className="text-xs tracking-wide text-muted uppercase">{overLabel}{innings.thisOver.length ? ` · ${overRuns}` : ""}</span>
                <div className="flex gap-1.5 overflow-x-auto">
                  {overBalls.length === 0 ? <span className="text-sm text-muted">—</span> : null}
                  {overBalls.map((token, index) => (
                    <BallChip key={`${token.label}-${index}`} token={token} />
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="border-t border-line bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          {innings.freeHit ? (
            <p className="mb-2 rounded-xl bg-[#e7f0ea] px-3 py-2 text-center text-sm font-medium text-extra">
              Free hit · only a run out
            </p>
          ) : null}
          {innings.needsBatter ? (
            <ArrivePanel
              doc={doc}
              innings={innings}
              title="Next batter"
              players={waitingPlayers(doc, innings)}
              onPick={(playerId) => push(doc, { type: "batter", innings: innings.index, playerId })}
            />
          ) : innings.needsBowler ? (
            <BowlerPanel doc={doc} innings={innings} required />
          ) : (
            <Pad
              onRun={(runs) => pushBall(doc, innings.index, { runs })}
              onSheet={setSheet}
              onUndo={() => undo(doc)}
              onSwap={() => push(doc, { type: "swap", innings: innings.index })}
            />
          )}
        </div>
      </div>

      {sheet === "wide" ? (
        <RunSheet title="Wide" hint="1 extra is already added. How many did they run?" runs={[0, 1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => pushBall(doc, innings.index, { runs, extra: "wide" })} />
      ) : null}
      {sheet === "bye" ? (
        <RunSheet title="Bye" hint="Runs taken as byes." runs={[1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => pushBall(doc, innings.index, { runs, extra: "bye" })} />
      ) : null}
      {sheet === "legbye" ? (
        <RunSheet title="Leg bye" hint="Runs taken as leg byes." runs={[1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => pushBall(doc, innings.index, { runs, extra: "legbye" })} />
      ) : null}
      {sheet === "noball" ? (
        <NoBallSheet innings={innings.index} onClose={() => setSheet(null)} onScore={(event) => push(doc, event)} />
      ) : null}
      {sheet === "wicket" ? (
        <WicketSheet doc={doc} innings={innings} onClose={() => setSheet(null)} onScore={(event) => push(doc, event)} />
      ) : null}
      {sheet === "card" ? (
        <div className="fixed inset-0 z-30 overflow-y-auto bg-background">
          <div className="mx-auto min-h-dvh w-full max-w-md px-4 py-4">
            <button type="button" onClick={() => setSheet(null)} className="text-sm font-medium">
              Back to scoring
            </button>
            <div className="mt-4">
              <ScorecardView doc={doc} view={view} />
            </div>
          </div>
        </div>
      ) : null}
      {sheet === "more" ? (
        <Sheet title="More" onClose={() => { setSheet(null); setConfirmEnd(false); }}>
          <div className="flex flex-col gap-2">
            <button type="button" className={quietClass} onClick={() => setSheet("retire")}>Retire a batter</button>
            <button type="button" className={quietClass} onClick={() => setSheet("replace")}>Change bowler</button>
            <button type="button" className={quietClass} onClick={() => setSheet("add")}>Add a player</button>
            {confirmEnd ? (
              <button type="button" className="h-12 rounded-xl bg-wicket font-medium text-white" onClick={() => push(doc, { type: "declare", innings: innings.index })}>
                Close the innings now
              </button>
            ) : (
              <button type="button" className="h-12 rounded-xl bg-wicket font-medium text-white" onClick={() => setConfirmEnd(true)}>
                End innings
              </button>
            )}
          </div>
        </Sheet>
      ) : null}
      {sheet === "replace" ? (
        <Sheet title="Change bowler" onClose={() => setSheet(null)}>
          <BowlerChoices doc={doc} innings={innings} onPick={(bowlerId) => push(doc, { type: "bowler", innings: innings.index, bowlerId })} />
        </Sheet>
      ) : null}
      {sheet === "add" ? (
        <Sheet title="Add a player" onClose={() => setSheet(null)}>
          <AddPlayerForm
            teams={[
              { id: innings.battingTeam, name: teamName(doc.setup, innings.battingTeam) },
              { id: innings.bowlingTeam, name: teamName(doc.setup, innings.bowlingTeam) },
            ]}
            onAdd={(team, name, phone) => {
              addPlayer(doc, team, name, phone);
              setSheet(null);
            }}
          />
        </Sheet>
      ) : null}
      {sheet === "retire" ? (
        <RetireSheet doc={doc} innings={innings} onClose={() => setSheet(null)} onScore={(event) => push(doc, event)} />
      ) : null}
    </AppFrame>
  );
}

function Pad({
  onRun,
  onSheet,
  onUndo,
  onSwap,
}: {
  onRun: (runs: number) => void;
  onSheet: (sheet: SheetName) => void;
  onUndo: () => void;
  onSwap: () => void;
}) {
  const runs = [0, 1, 2, 3, 4, 6];
  return (
    <div className="select-none">
      <div className="grid grid-cols-3 gap-2">
        {runs.map((runsValue) => (
          <button
            key={runsValue}
            type="button"
            onClick={() => onRun(runsValue)}
            className={`h-16 rounded-2xl text-2xl font-medium active:scale-[0.98] ${runsValue === 4 || runsValue === 6 ? "bg-ink text-white" : "border border-line bg-white"}`}
          >
            {runsValue}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-4 gap-2">
        <PadExtra label="Wd" onClick={() => onSheet("wide")} />
        <PadExtra label="Nb" onClick={() => onSheet("noball")} />
        <PadExtra label="Bye" onClick={() => onSheet("bye")} />
        <PadExtra label="Lb" onClick={() => onSheet("legbye")} />
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => onSheet("wicket")} className="h-14 rounded-2xl bg-wicket text-lg font-medium text-white">
          Wicket
        </button>
        <button type="button" onClick={onUndo} className="h-14 rounded-2xl border border-line bg-white text-lg font-medium">
          Undo
        </button>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <button type="button" onClick={() => onRun(5)} className="h-11 rounded-xl border border-line bg-white text-sm">5</button>
        <button type="button" onClick={onSwap} className="h-11 rounded-xl border border-line bg-white text-sm">Swap strike</button>
        <button type="button" onClick={() => onSheet("more")} className="h-11 rounded-xl border border-line bg-white text-sm">More</button>
      </div>
    </div>
  );
}

function PadExtra({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="h-12 rounded-xl bg-[#e7f0ea] text-sm font-medium text-extra">
      {label}
    </button>
  );
}

function BatterLine({ name, runs, balls, strike = false }: { name: string; runs: number; balls: number; strike?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <p className="truncate font-medium">
        {strike ? <span className="mr-1.5 inline-block size-2 rounded-full bg-ink align-middle" /> : null}
        {name}
      </p>
      <p className="shrink-0 tabular-nums">
        <span className="text-lg font-medium">{runs}</span>
        <span className="text-muted"> ({balls})</span>
        <span className="ml-3 text-sm text-muted">{formatStrike(runs, balls)}</span>
      </p>
    </div>
  );
}

function BallChip({ token }: { token: Token }) {
  return (
    <span className={`inline-flex h-8 min-w-8 items-center justify-center rounded-full px-2 text-sm font-medium ${chipClass(token.kind)}`}>
      {token.label}
    </span>
  );
}

function chipClass(kind: TokenKind) {
  if (kind === "four" || kind === "six") return "bg-ink text-white";
  if (kind === "wicket") return "bg-wicket text-white";
  if (kind === "wide" || kind === "noball" || kind === "bye" || kind === "legbye") return "bg-[#e7f0ea] text-extra";
  return "border border-line bg-white";
}

function RunSheet({
  title,
  hint,
  runs,
  onPick,
  onClose,
}: {
  title: string;
  hint: string;
  runs: number[];
  onPick: (runs: number) => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="text-sm text-muted">{hint}</p>
      <div className="mt-4 grid grid-cols-5 gap-2">
        {runs.map((value) => (
          <button key={value} type="button" onClick={() => onPick(value)} className="h-14 rounded-2xl bg-ink text-xl font-medium text-white">
            {value}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function NoBallSheet({
  innings,
  onScore,
  onClose,
}: {
  innings: 1 | 2;
  onScore: (event: MatchEvent) => void;
  onClose: () => void;
}) {
  const [source, setSource] = useState<"bat" | "bye" | "legbye">("bat");
  return (
    <Sheet title="No ball" onClose={onClose}>
      <p className="text-sm text-muted">1 extra is added. The next ball is a free hit.</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {(["bat", "bye", "legbye"] as const).map((item) => (
          <button key={item} type="button" onClick={() => setSource(item)} className={`h-11 rounded-xl text-sm ${source === item ? "bg-ink text-white" : "border border-line"}`}>
            {item === "bat" ? "Off the bat" : item === "bye" ? "Bye" : "Leg bye"}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {[0, 1, 2, 3, 4, 6].map((runs) => (
          <button
            key={runs}
            type="button"
            onClick={() =>
              onScore({
                type: "ball",
                innings,
                runs,
                extra: "noball",
                byeOrLeg: source === "bat" ? undefined : source,
              })
            }
            className="h-14 rounded-2xl border border-line text-xl font-medium"
          >
            {runs}
          </button>
        ))}
      </div>
    </Sheet>
  );
}

function WicketSheet({
  doc,
  innings,
  onScore,
  onClose,
}: {
  doc: MatchDoc;
  innings: InningsView;
  onScore: (event: MatchEvent) => void;
  onClose: () => void;
}) {
  const [delivery, setDelivery] = useState<"fair" | "wide" | "noball">("fair");
  const [kind, setKind] = useState<WicketKind | null>(innings.freeHit ? "runout" : null);
  const [fielderId, setFielderId] = useState<string | null>(null);
  const [outId, setOutId] = useState<string | null>(innings.strikerId);
  const [runs, setRuns] = useState(0);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const fielders = doc.players.filter((player) => player.team === innings.bowlingTeam);
  const allowed = kindsFor(delivery, innings.freeHit);
  const needsFielder = kind === "caught" || kind === "stumped" || kind === "runout";
  const askRuns = kind === "runout" || delivery === "wide";
  const closes = innings.waitingIds.length === 0 || (delivery === "fair" && innings.ballsLeft <= 1);
  const ready = Boolean(kind && outId && (!needsFielder || fielderId) && (closes || incomingId));

  function chooseDelivery(next: "fair" | "wide" | "noball") {
    setDelivery(next);
    const nextKinds = kindsFor(next, innings.freeHit);
    setKind((current) => (current && nextKinds.includes(current) ? current : innings.freeHit || next === "noball" ? "runout" : null));
    setFielderId(null);
    setRuns(0);
  }

  function save() {
    if (!kind || !outId) return;
    const extra: ExtraKind | undefined = delivery === "wide" ? "wide" : delivery === "noball" ? "noball" : undefined;
    onScore({
      type: "ball",
      innings: innings.index,
      runs: askRuns ? runs : 0,
      extra,
      wicket: { kind, outId, fielderId: fielderId ?? undefined },
      incomingId: closes ? undefined : incomingId ?? undefined,
    });
  }

  return (
    <Sheet title="Wicket" onClose={onClose}>
      {innings.freeHit ? <p className="mb-3 text-sm text-extra">Free hit. Only a run out stands.</p> : null}
      <div className="grid grid-cols-3 gap-2">
        {(["fair", "wide", "noball"] as const).map((item) => (
          <button key={item} type="button" onClick={() => chooseDelivery(item)} className={`h-10 rounded-xl text-sm capitalize ${delivery === item ? "bg-ink text-white" : "border border-line"}`}>
            {item === "fair" ? "Fair ball" : item === "wide" ? "Wide" : "No ball"}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {wicketLabels.filter((item) => allowed.includes(item.kind)).map((item) => (
          <button key={item.kind} type="button" onClick={() => { setKind(item.kind); setFielderId(null); }} className={`h-11 rounded-xl text-sm ${kind === item.kind ? "bg-wicket text-white" : "border border-line"}`}>
            {item.label}
          </button>
        ))}
      </div>
      {kind === "runout" ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {[innings.strikerId, innings.nonStrikerId].filter((id): id is string => Boolean(id)).map((id) => (
            <button key={id} type="button" onClick={() => setOutId(id)} className={`h-11 rounded-xl text-sm ${outId === id ? "bg-ink text-white" : "border border-line"}`}>
              {displayName(doc.players, id)}
              {id === innings.strikerId ? " · strike" : ""}
            </button>
          ))}
        </div>
      ) : null}
      {askRuns ? (
        <div className="mt-3">
          <p className="text-sm text-muted">{delivery === "wide" ? "Runs taken, besides the wide" : "Runs completed"}</p>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map((value) => (
              <button key={value} type="button" onClick={() => setRuns(value)} className={`h-11 rounded-xl ${runs === value ? "bg-ink text-white" : "border border-line"}`}>
                {value}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {needsFielder ? (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-sm text-muted">{kind === "caught" ? "Catcher" : kind === "stumped" ? "Keeper" : "Fielder"}</p>
          {fielders
            .filter((player) => kind !== "stumped" || player.id !== innings.bowlerId)
            .map((player) => (
              <button key={player.id} type="button" onClick={() => setFielderId(player.id)} className={`h-11 rounded-xl px-3 text-left text-sm ${fielderId === player.id ? "bg-ink text-white" : "border border-line"}`}>
                {kind === "caught" && player.id === innings.bowlerId ? "Caught & bowled" : displayName(doc.players, player.id)}
              </button>
            ))}
        </div>
      ) : null}
      {closes ? (
        <p className="mt-3 text-sm text-muted">This closes the innings.</p>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-sm text-muted">Next batter</p>
          {waitingPlayers(doc, innings).map((player) => (
            <button key={player.id} type="button" onClick={() => setIncomingId(player.id)} className={`rounded-xl px-3 py-2 text-left ${incomingId === player.id ? "bg-ink text-white" : "border border-line"}`}>
              <span className="block font-medium">{displayName(doc.players, player.id)}</span>
              <span className={`block text-xs ${incomingId === player.id ? "text-white/70" : "text-muted"}`}>{player.phone || "No number"}</span>
            </button>
          ))}
        </div>
      )}
      <button type="button" disabled={!ready} onClick={save} className={`${primaryClass} mt-4 w-full disabled:opacity-40`}>
        Confirm wicket
      </button>
    </Sheet>
  );
}

function RetireSheet({
  doc,
  innings,
  onScore,
  onClose,
}: {
  doc: MatchDoc;
  innings: InningsView;
  onScore: (event: MatchEvent) => void;
  onClose: () => void;
}) {
  const ends = [innings.strikerId, innings.nonStrikerId].filter((id): id is string => Boolean(id));
  const [playerId, setPlayerId] = useState(ends[0] ?? "");
  const [hurt, setHurt] = useState(true);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const waiting = waitingPlayers(doc, innings);
  const ready = Boolean(playerId && (waiting.length === 0 || incomingId));

  return (
    <Sheet title="Retire" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        {ends.map((id) => (
          <button key={id} type="button" onClick={() => setPlayerId(id)} className={`h-11 rounded-xl text-sm ${playerId === id ? "bg-ink text-white" : "border border-line"}`}>
            {displayName(doc.players, id)}
          </button>
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setHurt(true)} className={`h-11 rounded-xl text-sm ${hurt ? "bg-ink text-white" : "border border-line"}`}>Retired hurt</button>
        <button type="button" onClick={() => setHurt(false)} className={`h-11 rounded-xl text-sm ${!hurt ? "bg-wicket text-white" : "border border-line"}`}>Retired out</button>
      </div>
      {waiting.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No one is left to come in. This closes the innings.</p>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <p className="text-sm text-muted">Next batter</p>
          {waiting.map((player) => (
            <button key={player.id} type="button" onClick={() => setIncomingId(player.id)} className={`h-11 rounded-xl px-3 text-left text-sm ${incomingId === player.id ? "bg-ink text-white" : "border border-line"}`}>
              {displayName(doc.players, player.id)}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        disabled={!ready}
        onClick={() =>
          onScore({
            type: "retire",
            innings: innings.index,
            playerId,
            hurt,
            incomingId: incomingId ?? undefined,
          })
        }
        className={`${primaryClass} mt-4 w-full disabled:opacity-40`}
      >
        Confirm
      </button>
    </Sheet>
  );
}

function ArrivePanel({
  doc,
  innings,
  title,
  players,
  onPick,
}: {
  doc: MatchDoc;
  innings: InningsView;
  title: string;
  players: Player[];
  onPick: (id: string) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{title}</p>
      <div className="flex max-h-52 flex-col gap-2 overflow-y-auto">
        {players.map((player) => (
          <button key={player.id} type="button" onClick={() => onPick(player.id)} className="rounded-xl border border-line bg-white px-3 py-2 text-left">
            <span className="block font-medium">{displayName(doc.players, player.id)}</span>
            <span className="block text-xs text-muted">{player.phone || "No number"}</span>
          </button>
        ))}
      </div>
      <button type="button" onClick={() => undo(doc)} className={`${quietClass} mt-2 w-full`}>Undo</button>
      <AddPlayerForm
        teams={[{ id: innings.battingTeam, name: teamName(doc.setup, innings.battingTeam) }]}
        onAdd={(team, name, phone) => addPlayer(doc, team, name, phone)}
      />
    </div>
  );
}

function BowlerPanel({ doc, innings, required }: { doc: MatchDoc; innings: InningsView; required?: boolean }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium">{required ? "Next bowler" : "Bowler"}</p>
      <BowlerChoices
        doc={doc}
        innings={innings}
        onPick={(bowlerId) => push(doc, { type: "bowler", innings: innings.index, bowlerId })}
      />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button type="button" onClick={() => undo(doc)} className={quietClass}>Undo</button>
        <button type="button" onClick={() => push(doc, { type: "declare", innings: innings.index })} className="h-12 rounded-xl bg-wicket font-medium text-white">
          End innings
        </button>
      </div>
    </div>
  );
}

function BowlerChoices({
  doc,
  innings,
  onPick,
}: {
  doc: MatchDoc;
  innings: InningsView;
  onPick: (id: string) => void;
}) {
  const per = doc.setup.ballsPerOver;
  return (
    <div className="flex max-h-52 flex-col gap-2 overflow-y-auto">
      {doc.players.filter((player) => player.team === innings.bowlingTeam).map((player) => {
        const reason = bowlerBlock(doc, innings, player.id);
        const bowled = innings.bowlers.find((bowler) => bowler.id === player.id);
        return (
          <button
            key={player.id}
            type="button"
            disabled={Boolean(reason)}
            onClick={() => onPick(player.id)}
            className="rounded-xl border border-line bg-white px-3 py-2 text-left disabled:opacity-40"
          >
            <span className="block font-medium">{displayName(doc.players, player.id)}</span>
            <span className="block text-xs text-muted">
              {reason ?? (bowled ? figures(bowled.balls, bowled.maidens, bowled.runs, bowled.wickets, per) : "Yet to bowl")}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function AddPlayerForm({
  teams,
  onAdd,
}: {
  teams: { id: TeamId; name: string }[];
  onAdd: (team: TeamId, name: string, phone: string) => void;
}) {
  const [team, setTeam] = useState<TeamId>(teams[0]?.id ?? "a");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <form
      className="mt-3 flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) return;
        onAdd(team, name.trim(), phone.trim());
        setName("");
        setPhone("");
      }}
    >
      {teams.length > 1 ? (
        <div className="grid grid-cols-2 gap-2">
          {teams.map((item) => (
            <button key={item.id} type="button" onClick={() => setTeam(item.id)} className={`h-10 truncate rounded-xl px-2 text-sm ${team === item.id ? "bg-ink text-white" : "border border-line"}`}>
              {item.name}
            </button>
          ))}
        </div>
      ) : null}
      <input value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="Player name" autoComplete="off" />
      <input value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} placeholder="Number" inputMode="tel" autoComplete="off" />
      <button type="submit" className={quietClass}>Add player</button>
    </form>
  );
}

function creaseBatter(innings: InningsView, players: Player[], id: string | null) {
  const batter = innings.batters.find((item) => item.id === id);
  return {
    name: id ? displayName(players, id) : "—",
    runs: batter?.runs ?? 0,
    balls: batter?.balls ?? 0,
  };
}

function waitingPlayers(doc: MatchDoc, innings: InningsView) {
  return innings.waitingIds
    .map((id) => doc.players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));
}

function kindsFor(delivery: "fair" | "wide" | "noball", freeHit: boolean): WicketKind[] {
  if (freeHit || delivery === "noball") return ["runout"];
  if (delivery === "wide") return ["stumped", "hitwicket", "runout"];
  return ["bowled", "caught", "lbw", "hitwicket", "stumped", "runout"];
}

function bowlerBlock(doc: MatchDoc, innings: InningsView, playerId: string) {
  if (bowlerIsCapped(innings.bowlers, playerId, doc.setup.overs, doc.setup.ballsPerOver)) return "Over limit";
  if (playerId === innings.lastBowlerId) return "Bowled the last over";
  if (!innings.needsBowler && playerId === innings.bowlerId) return "Bowling now";
  return null;
}

function push(doc: MatchDoc, event: MatchEvent) {
  updateCurrent((current) => ({ ...current, events: [...current.events, event] }));
  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(10);
  }
  void doc;
}

function pushBall(
  doc: MatchDoc,
  innings: 1 | 2,
  input: { runs: number; extra?: ExtraKind; byeOrLeg?: "bye" | "legbye" },
) {
  push(doc, { type: "ball", innings, ...input });
}

function undo(doc: MatchDoc) {
  updateCurrent((current) => ({ ...current, events: current.events.slice(0, -1) }));
  void doc;
}

function addPlayer(doc: MatchDoc, team: TeamId, name: string, phone: string) {
  updateCurrent((current) => ({
    ...current,
    players: [...current.players, { id: crypto.randomUUID(), team, name, phone }],
  }));
  void doc;
}
