"use client";

import { useState } from "react";
import type { InningsView, MatchDoc, TeamId } from "@/lib/cricket/types";
import { displayName, oversText, teamName, formatRate } from "@/lib/cricket/format";
import { updateCurrent } from "@/lib/scorer-store";
import { AppFrame, primaryClass, quietClass } from "./ui";

export function LineupPicker({
  doc,
  innings,
  battingTeam,
  bowlingTeam,
  summary,
  onHome,
  onEditSquad,
}: {
  doc: MatchDoc;
  innings: 1 | 2;
  battingTeam: TeamId;
  bowlingTeam: TeamId;
  summary?: InningsView | null;
  onHome: () => void;
  onEditSquad?: () => void;
}) {
  const batters = doc.players.filter((player) => player.team === battingTeam);
  const bowlers = doc.players.filter((player) => player.team === bowlingTeam);
  const [strikerId, setStrikerId] = useState<string | null>(null);
  const [nonStrikerId, setNonStrikerId] = useState<string | null>(null);
  const [bowlerId, setBowlerId] = useState<string | null>(null);
  const ready = Boolean(strikerId && nonStrikerId && bowlerId && strikerId !== nonStrikerId);

  function start() {
    if (!strikerId || !nonStrikerId || !bowlerId) return;
    updateCurrent((current) => ({
      ...current,
      step: "lineup",
      events: [
        ...current.events,
        { type: "start", innings, strikerId, nonStrikerId, bowlerId },
      ],
    }));
  }

  return (
    <AppFrame onHome={onHome}>
      <div className="flex flex-1 flex-col gap-5 px-4 pb-8">
        {summary ? (
          <section className="rounded-[28px] border border-line bg-white p-5">
            <p className="text-xs tracking-[0.16em] text-muted uppercase">
              {teamName(doc.setup, summary.battingTeam)} · 1st innings
            </p>
            <p className="display mt-2 text-5xl leading-none">
              {summary.runs}/{summary.wickets}
            </p>
            <p className="mt-2 text-sm text-muted">
              {oversText(summary.legalBalls, doc.setup.ballsPerOver)} ov · CRR {formatRate(summary.crr)}
            </p>
            <p className="mt-4 rounded-2xl bg-[#e7f0ea] px-4 py-3 font-medium">
              {teamName(doc.setup, battingTeam)} need {summary.runs + 1}
            </p>
          </section>
        ) : (
          <div>
            <h1 className="display text-4xl leading-none">Openers</h1>
            <p className="mt-3 text-muted">
              {teamName(doc.setup, battingTeam)} bat. {teamName(doc.setup, bowlingTeam)} bowl.
            </p>
          </div>
        )}

        <Picker
          title="On strike"
          players={batters}
          all={doc.players}
          selected={strikerId}
          disabled={nonStrikerId}
          onPick={setStrikerId}
        />
        <Picker
          title="Other end"
          players={batters}
          all={doc.players}
          selected={nonStrikerId}
          disabled={strikerId}
          onPick={setNonStrikerId}
        />
        <Picker
          title="Opening bowler"
          players={bowlers}
          all={doc.players}
          selected={bowlerId}
          onPick={setBowlerId}
        />

        <button type="button" disabled={!ready} onClick={start} className={`${primaryClass} w-full disabled:opacity-40`}>
          {innings === 1 ? "Start the innings" : "Start the chase"}
        </button>
        {onEditSquad ? (
          <button type="button" onClick={onEditSquad} className={`${quietClass} w-full`}>
            Edit squads
          </button>
        ) : null}
      </div>
    </AppFrame>
  );
}

function Picker({
  title,
  players,
  all,
  selected,
  disabled,
  onPick,
}: {
  title: string;
  players: MatchDoc["players"];
  all: MatchDoc["players"];
  selected: string | null;
  disabled?: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <section>
      <h2 className="text-sm text-muted">{title}</h2>
      <div className="mt-2 flex flex-col gap-2">
        {players.map((player) => {
          const on = player.id === selected;
          const blocked = player.id === disabled;
          return (
            <button
              key={player.id}
              type="button"
              disabled={blocked}
              onClick={() => onPick(player.id)}
              className={`rounded-2xl px-4 py-3 text-left disabled:opacity-30 ${on ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              <span className="block font-medium">{displayName(all, player.id)}</span>
              <span className={`block text-sm ${on ? "text-white/70" : "text-muted"}`}>
                {player.phone || "No number"}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
