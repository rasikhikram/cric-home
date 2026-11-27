"use client";

import { useState, useSyncExternalStore } from "react";
import { project } from "@/lib/cricket/engine";
import {
  otherTeam,
  oversText,
  resultSentence,
  teamName,
} from "@/lib/cricket/format";
import type { MatchDoc, Setup } from "@/lib/cricket/types";
import {
  beginMatch,
  parseStore,
  readRaw,
  removeArchived,
  resumeArchived,
  subscribe,
  updateCurrent,
} from "@/lib/scorer-store";
import { LineupPicker } from "./lineup-picker";
import { LiveScorer } from "./live-scorer";
import { ScorecardView } from "./scorecard-view";
import { SetupForm } from "./setup-form";
import { SquadEditor } from "./squad-editor";
import { AppFrame, primaryClass } from "./ui";

export function ScorerApp() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const store = parseStore(raw);
  const [browsing, setBrowsing] = useState(false);
  const [creating, setCreating] = useState(false);
  const doc = store.current;

  if (creating || (doc && doc.events.length === 0 && doc.step === "setup" && !browsing)) {
    return (
      <SetupForm
        initial={creating ? undefined : doc?.setup}
        submitLabel="Pick the squads"
        onHome={() => {
          setCreating(false);
          setBrowsing(true);
        }}
        onSubmit={(setup) => {
          saveSetup(setup, creating || !doc);
          setCreating(false);
          setBrowsing(false);
        }}
      />
    );
  }

  if (!doc || browsing) {
    return (
      <Home
        current={store.current}
        archive={store.archive}
        onNew={() => setCreating(true)}
        onOpen={(id) => {
          if (id) resumeArchived(id);
          setBrowsing(false);
          setCreating(false);
        }}
        onRemove={removeArchived}
      />
    );
  }

  if (doc.events.length === 0 && doc.step === "squads") {
    return <SquadEditor doc={doc} onHome={() => setBrowsing(true)} />;
  }

  const view = project(doc);

  if (view.phase === "openers-1") {
    return (
      <LineupPicker
        doc={doc}
        innings={1}
        battingTeam={view.battingFirst}
        bowlingTeam={otherTeam(view.battingFirst)}
        onHome={() => setBrowsing(true)}
        onEditSquad={() => updateCurrent((current) => ({ ...current, step: "squads" }))}
      />
    );
  }

  if (view.phase === "break" && view.innings1) {
    return (
      <LineupPicker
        doc={doc}
        innings={2}
        battingTeam={otherTeam(view.battingFirst)}
        bowlingTeam={view.battingFirst}
        summary={view.innings1}
        onHome={() => setBrowsing(true)}
      />
    );
  }

  if (view.phase === "result") {
    return (
      <AppFrame
        onHome={() => setBrowsing(true)}
        action={
          <button type="button" onClick={() => setCreating(true)} className="text-sm font-medium">
            New match
          </button>
        }
      >
        <div className="px-4 pb-10">
          <ScorecardView doc={doc} view={view} />
        </div>
      </AppFrame>
    );
  }

  return <LiveScorer doc={doc} onHome={() => setBrowsing(true)} />;
}

function saveSetup(setup: Setup, fresh: boolean) {
  if (fresh) {
    beginMatch({
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      setup,
      players: [],
      events: [],
      step: "squads",
    });
    return;
  }
  updateCurrent((current) => ({ ...current, setup, step: "squads" }));
}

function Home({
  current,
  archive,
  onNew,
  onOpen,
  onRemove,
}: {
  current: MatchDoc | null;
  archive: MatchDoc[];
  onNew: () => void;
  onOpen: (id?: string) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <AppFrame>
      <div className="flex flex-1 flex-col px-4 pb-10">
        <h1 className="display text-5xl leading-none">Score the match.</h1>
        <p className="mt-4 text-muted">
          Ball by ball, on this phone. Run rate and required rate update with every ball. Nothing is sent anywhere yet.
        </p>
        {current ? (
          <button type="button" onClick={() => onOpen()} className="mt-6 rounded-[28px] border border-line bg-white p-5 text-left">
            <p className="text-xs tracking-[0.16em] text-muted uppercase">Resume</p>
            <p className="mt-2 text-lg font-medium">
              {current.setup.teamA} vs {current.setup.teamB}
            </p>
            <p className="mt-1 text-sm text-muted">{blurb(current)}</p>
          </button>
        ) : null}
        <button type="button" onClick={onNew} className={`${primaryClass} mt-4 w-full`}>
          New match
        </button>
        {archive.length ? (
          <div className="mt-8">
            <h2 className="text-sm text-muted">Recent</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {archive.map((match) => (
                <li key={match.id} className="flex items-center gap-2">
                  <button type="button" onClick={() => onOpen(match.id)} className="flex-1 rounded-xl border border-line bg-white px-4 py-3 text-left">
                    <span className="block font-medium">
                      {match.setup.teamA} vs {match.setup.teamB}
                    </span>
                    <span className="mt-1 block text-sm text-muted">{blurb(match)}</span>
                  </button>
                  <button type="button" onClick={() => onRemove(match.id)} className="text-sm text-wicket">
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </AppFrame>
  );
}

function blurb(doc: MatchDoc) {
  try {
    const view = project(doc);
    if (view.result) return resultSentence(doc.setup, view.result);
    const innings = view.current === 2 ? view.innings2 : (view.innings1 ?? view.innings2);
    if (!innings) return "Squads open";
    return `${teamName(doc.setup, innings.battingTeam)} ${innings.runs}/${innings.wickets} (${oversText(innings.legalBalls, doc.setup.ballsPerOver)})`;
  } catch {
    return "Saved match";
  }
}
