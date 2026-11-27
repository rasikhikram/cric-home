"use client";

import { useState } from "react";
import { bowlerQuota } from "@/lib/cricket/engine";
import type { Setup, TeamId } from "@/lib/cricket/types";
import { AppFrame, fieldClass, primaryClass, quietClass } from "./ui";

function quotaNote(overs: number) {
  const { base, extraSlots } = bowlerQuota(overs);
  if (extraSlots === 0) return `Each bowler can bowl ${base} ${base === 1 ? "over" : "overs"}.`;
  if (base === 0) return `${extraSlots} ${extraSlots === 1 ? "bowler bowls" : "bowlers bowl"} 1 over.`;
  const who = extraSlots === 1 ? "One bowler" : `${extraSlots} bowlers`;
  return `${who} can bowl ${base + 1} overs. The rest can bowl ${base}.`;
}

export function SetupForm({
  initial,
  onSubmit,
  onHome,
  submitLabel,
}: {
  initial?: Setup;
  onSubmit: (setup: Setup) => void;
  onHome: () => void;
  submitLabel: string;
}) {
  const [teamA, setTeamA] = useState(initial?.teamA ?? "");
  const [teamB, setTeamB] = useState(initial?.teamB ?? "");
  const [overs, setOvers] = useState(initial?.overs ?? 6);
  const [ballsPerOver, setBallsPerOver] = useState(initial?.ballsPerOver ?? 6);
  const [tossWonBy, setTossWonBy] = useState<TeamId>(initial?.tossWonBy ?? "a");
  const [decision, setDecision] = useState<"bat" | "bowl">(initial?.decision ?? "bat");
  const [error, setError] = useState("");

  function submit() {
    const a = teamA.trim();
    const b = teamB.trim();
    if (!a || !b) {
      setError("Both teams need a name.");
      return;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setError("Use two different team names.");
      return;
    }
    if (overs < 1 || overs > 50) {
      setError("Overs should be between 1 and 50.");
      return;
    }
    onSubmit({
      teamA: a,
      teamB: b,
      overs,
      ballsPerOver,
      tossWonBy,
      decision,
      maxBowlerOvers: null,
    });
  }

  return (
    <AppFrame onHome={onHome}>
      <div className="flex flex-1 flex-col px-4 pb-8">
        <h1 className="display text-4xl leading-none">New match</h1>
        <p className="mt-3 text-muted">
          Two teams, the overs, and the toss. Scoring stays on this phone.
        </p>

        <label className="mt-6 text-sm text-muted" htmlFor="team-a">
          Team A
        </label>
        <input id="team-a" value={teamA} onChange={(event) => setTeamA(event.target.value)} className={`${fieldClass} mt-2`} placeholder="Gulberg XI" autoComplete="off" />

        <label className="mt-4 text-sm text-muted" htmlFor="team-b">
          Team B
        </label>
        <input id="team-b" value={teamB} onChange={(event) => setTeamB(event.target.value)} className={`${fieldClass} mt-2`} placeholder="Model Town" autoComplete="off" />

        <div className="mt-5 flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">Overs</p>
            <p className="display mt-1 text-3xl tabular-nums">{overs}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className={quietClass} onClick={() => setOvers((value) => Math.max(1, value - 1))}>−</button>
            <button type="button" className={quietClass} onClick={() => setOvers((value) => Math.min(50, value + 1))}>+</button>
          </div>
        </div>

        <p className="mt-5 text-sm text-muted">Balls in an over</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {[5, 6, 7].map((count) => (
            <button
              key={count}
              type="button"
              onClick={() => setBallsPerOver(count)}
              className={`h-11 rounded-xl tabular-nums ${ballsPerOver === count ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              {count}
            </button>
          ))}
        </div>

        <p className="mt-2 text-sm text-muted">{quotaNote(overs)}</p>

        <p className="mt-5 text-sm text-muted">Toss won by</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["a", "b"] as const).map((team) => (
            <button
              key={team}
              type="button"
              onClick={() => setTossWonBy(team)}
              className={`h-11 truncate rounded-xl px-3 ${tossWonBy === team ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              {(team === "a" ? teamA : teamB).trim() || (team === "a" ? "Team A" : "Team B")}
            </button>
          ))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {(["bat", "bowl"] as const).map((choice) => (
            <button
              key={choice}
              type="button"
              onClick={() => setDecision(choice)}
              className={`h-11 rounded-xl capitalize ${decision === choice ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              {choice}
            </button>
          ))}
        </div>

        {error ? <p className="mt-4 text-sm text-wicket">{error}</p> : null}
        <button type="button" onClick={submit} className={`${primaryClass} mt-6 w-full`}>
          {submitLabel}
        </button>
      </div>
    </AppFrame>
  );
}
