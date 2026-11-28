import { Component, useState, useSyncExternalStore, type ReactNode } from "react";
import { project } from "./lib/cricket/engine";
import { newId } from "./lib/id";
import { battingFirst, otherTeam } from "./lib/cricket/format";
import type { MatchDoc, Setup } from "./lib/cricket/types";
import { NavProvider, type AppNav } from "./nav";
import { CreaseScreen } from "./screens/Crease";
import { LiveScreen } from "./screens/Live";
import { BackupScreen, MatchList, Menu, TeamsScreen } from "./screens/Menu";
import { Scorecard } from "./screens/Scorecard";
import { SetupScreen } from "./screens/Setup";
import {
  beginMatch,
  getRaw,
  parseStore,
  removeArchived,
  resumeArchived,
  subscribe,
  updateCurrent,
} from "./store";
import { Screen } from "./ui";
import { Text } from "react-native";

export function Scorer() {
  const raw = useSyncExternalStore(subscribe, getRaw, () => null);
  const store = parseStore(raw);
  const [browsing, setBrowsing] = useState(true);
  const [creating, setCreating] = useState(false);
  const [panel, setPanel] = useState<"menu" | "teams" | "history" | "storage" | "backup">("menu");
  const [note, setNote] = useState("");
  const doc = store.current;
  const goHome = () => {
    setCreating(false);
    setBrowsing(true);
    setPanel("menu");
  };
  const nav: AppNav = {
    home: goHome,
    manageTeams: () => {
      setNote("");
      setCreating(false);
      setBrowsing(true);
      setPanel("teams");
    },
    resume: () => {
      if (!store.current) {
        setNote("No match is open. Start one, or load a saved match.");
        goHome();
        return;
      }
      setNote("");
      setCreating(false);
      setBrowsing(false);
      setPanel("menu");
    },
    newMatch: () => {
      setNote("");
      setCreating(true);
      setBrowsing(false);
      setPanel("menu");
    },
    history: () => {
      setNote("");
      setCreating(false);
      setBrowsing(true);
      setPanel("history");
    },
    backup: () => {
      setNote("");
      setCreating(false);
      setBrowsing(true);
      setPanel("backup");
    },
    storage: () => {
      setNote("");
      setCreating(false);
      setBrowsing(true);
      setPanel("storage");
    },
  };

  let page;
  if (creating || (doc && doc.events.length === 0 && doc.step === "setup" && !browsing)) {
    page = (
      <SetupScreen
        initial={creating ? undefined : doc?.setup}
        onHome={goHome}
        onSubmit={(setup) => {
          saveSetup(setup, creating || !doc);
          setCreating(false);
          setBrowsing(false);
        }}
      />
    );
  } else if (!doc || browsing) {
    const saved = savedMatches(store.current, store.archive);
    const openSaved = (id: string) => {
      if (store.current?.id !== id) resumeArchived(id);
      setCreating(false);
      setBrowsing(false);
      setPanel("menu");
      setNote("");
    };
    if (panel === "teams") page = <TeamsScreen onBack={goHome} />;
    else if (panel === "backup") page = <BackupScreen onBack={goHome} />;
    else if (panel === "history") {
      page = (
        <MatchList
          title="History"
          matches={saved}
          empty="No matches yet."
          onBack={goHome}
          onOpen={openSaved}
          onRemove={removeArchived}
        />
      );
    } else if (panel === "storage") {
      page = (
        <MatchList
          title="Saved matches"
          matches={saved}
          empty="No match is saved on this phone."
          onBack={goHome}
          onOpen={openSaved}
        />
      );
    } else {
      page = (
        <Menu
          note={note}
          onManageTeams={() => {
            setNote("");
            setPanel("teams");
          }}
          onResume={() => {
            if (!store.current) {
              setNote("No match is open. Start one, or load a saved match.");
              return;
            }
            setNote("");
            setCreating(false);
            setBrowsing(false);
          }}
          onNew={() => {
            setNote("");
            setCreating(true);
          }}
          onHistory={() => {
            setNote("");
            setPanel("history");
          }}
          onBackup={() => {
            setNote("");
            setPanel("backup");
          }}
          onStorage={() => {
            setNote("");
            setPanel("storage");
          }}
        />
      );
    }
  } else if (doc.events.length === 0) {
    const battingTeam = battingFirst(doc.setup);
    page = doc.setup.givenFirst ? (
      <CreaseScreen
        doc={doc}
        innings={2}
        battingTeam={otherTeam(battingTeam)}
        bowlingTeam={battingTeam}
        summary={project(doc).innings1}
        onHome={goHome}
      />
    ) : (
      <CreaseScreen
        doc={doc}
        innings={1}
        battingTeam={battingTeam}
        bowlingTeam={otherTeam(battingTeam)}
        onHome={goHome}
      />
    );
  } else {
    const view = project(doc);
    if (view.phase === "break" && view.innings1) {
      page = (
        <CreaseScreen
          doc={doc}
          innings={2}
          battingTeam={otherTeam(view.battingFirst)}
          bowlingTeam={view.battingFirst}
          summary={view.innings1}
          onHome={goHome}
        />
      );
    } else if (view.phase === "result") {
      page = (
        <Screen onHome={goHome}>
          <Scorecard doc={doc} view={view} />
        </Screen>
      );
    } else page = <LiveScreen doc={doc} onHome={goHome} />;
  }

  return (
    <NavProvider value={nav}>
      <ScoringBoundary onHome={goHome}>{page}</ScoringBoundary>
    </NavProvider>
  );
}

class ScoringBoundary extends Component<{ children: ReactNode; onHome: () => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <Screen
        onHome={() => {
          this.setState({ failed: false });
          this.props.onHome();
        }}
      >
        <Text>Scoring could not open. Go home and start the match again.</Text>
      </Screen>
    );
  }
}

function saveSetup(setup: Setup, fresh: boolean) {
  if (fresh) {
    beginMatch({
      id: newId(),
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

function savedMatches(current: MatchDoc | null, archive: MatchDoc[]) {
  if (!current) return archive;
  if (archive.some((match) => match.id === current.id)) return archive;
  return [current, ...archive];
}
