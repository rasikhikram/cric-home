"use client";

import { useState } from "react";
import type { MatchDoc, Player, TeamId } from "@/lib/cricket/types";
import { teamName } from "@/lib/cricket/format";
import { updateCurrent } from "@/lib/scorer-store";
import { AppFrame, fieldClass, primaryClass, quietClass } from "./ui";

export function SquadEditor({ doc, onHome }: { doc: MatchDoc; onHome: () => void }) {
  const [team, setTeam] = useState<TeamId>("a");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const side = doc.players.filter((player) => player.team === team);
  const ready =
    doc.players.filter((player) => player.team === "a").length >= 2 &&
    doc.players.filter((player) => player.team === "b").length >= 2;

  function add() {
    const clean = name.trim();
    if (!clean) {
      setError("Enter the player's name.");
      return;
    }
    const player: Player = {
      id: crypto.randomUUID(),
      team,
      name: clean,
      phone: phone.trim(),
    };
    updateCurrent((current) => ({ ...current, players: [...current.players, player] }));
    setName("");
    setPhone("");
    setError("");
  }

  function remove(id: string) {
    updateCurrent((current) => ({
      ...current,
      players: current.players.filter((player) => player.id !== id),
    }));
  }

  return (
    <AppFrame onHome={onHome}>
      <div className="flex flex-1 flex-col px-4 pb-8">
        <h1 className="display text-4xl leading-none">Squads</h1>
        <p className="mt-3 text-muted">
          Name on top, number underneath. At least two players a side.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          {(["a", "b"] as const).map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setTeam(id)}
              className={`h-11 truncate rounded-xl px-3 ${team === id ? "bg-ink text-white" : "border border-line bg-white"}`}
            >
              {teamName(doc.setup, id)}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2">
          <input value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} placeholder="Player name" autoComplete="off" />
          <input value={phone} onChange={(event) => setPhone(event.target.value)} className={fieldClass} placeholder="03xx xxxxxxx" inputMode="tel" autoComplete="off" />
          <button type="button" onClick={add} className={quietClass}>
            Add to {teamName(doc.setup, team)}
          </button>
          {error ? <p className="text-sm text-wicket">{error}</p> : null}
        </div>

        <ul className="mt-5 flex flex-col gap-2">
          {side.map((player) => (
            <li key={player.id} className="flex items-center justify-between rounded-2xl border border-line bg-white px-4 py-3">
              <div>
                <p className="font-medium">{player.name}</p>
                <p className="text-sm text-muted">{player.phone || "No number"}</p>
              </div>
              <button type="button" onClick={() => remove(player.id)} className="text-sm text-wicket">
                Remove
              </button>
            </li>
          ))}
          {side.length === 0 ? <li className="text-sm text-muted">No players yet.</li> : null}
        </ul>

        <div className="mt-6 flex flex-col gap-2">
          <button
            type="button"
            disabled={!ready}
            onClick={() => updateCurrent((current) => ({ ...current, step: "lineup" }))}
            className={`${primaryClass} w-full disabled:opacity-40`}
          >
            Pick the openers
          </button>
          <button
            type="button"
            onClick={() => updateCurrent((current) => ({ ...current, step: "setup" }))}
            className={`${quietClass} w-full`}
          >
            Edit the match
          </button>
        </div>
      </div>
    </AppFrame>
  );
}
