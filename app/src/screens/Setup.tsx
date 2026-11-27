import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { bowlerQuota } from "../lib/cricket/engine";
import type { Setup, TeamId } from "../lib/cricket/types";
import { loadTeams, saveTeams, type SavedTeam } from "../teams";
import { colors } from "../theme";
import { Choice, Field, PrimaryButton, Screen } from "../ui";

export function SetupScreen({
  initial,
  onSubmit,
  onHome,
}: {
  initial?: Setup;
  onSubmit: (setup: Setup) => void;
  onHome: () => void;
}) {
  const [kind, setKind] = useState<"match" | "tournament">(initial?.kind ?? "match");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [ground, setGround] = useState(initial?.ground ?? "");
  const [teamA, setTeamA] = useState(initial?.teamA ?? "");
  const [teamB, setTeamB] = useState(initial?.teamB ?? "");
  const [oversText, setOversText] = useState(String(initial?.overs ?? 6));
  const [tossWonBy, setTossWonBy] = useState<TeamId>(initial?.tossWonBy ?? "a");
  const [decision, setDecision] = useState<"bat" | "bowl">(initial?.decision ?? "bat");
  const [saved, setSaved] = useState<SavedTeam[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadTeams().then(setSaved);
  }, []);

  function submit() {
    const name = title.trim();
    const a = teamA.trim();
    const b = teamB.trim();
    if (!name) {
      setError(kind === "tournament" ? "The tournament needs a name." : "The match needs a name.");
      return;
    }
    if (!a || !b) {
      setError("Both teams need a name.");
      return;
    }
    if (a.toLowerCase() === b.toLowerCase()) {
      setError("Use two different team names.");
      return;
    }
    const overs = Number(oversText.trim());
    if (!Number.isInteger(overs) || overs < 1 || overs > 50) {
      setError("Overs should be a whole number from 1 to 50.");
      return;
    }
    const next = remember(saved, [a, b]);
    setSaved(next);
    void saveTeams(next);
    onSubmit({
      kind,
      title: name,
      ground: ground.trim(),
      teamA: a,
      teamB: b,
      overs,
      ballsPerOver: 6,
      wickets: 10,
      tossWonBy,
      decision,
      maxBowlerOvers: null,
    });
  }

  return (
    <Screen onHome={onHome}>
      <Text style={styles.title}>{kind === "tournament" ? "New tournament" : "New match"}</Text>
      <Text style={styles.muted}>Fill the form. Player names come after this, then the first ball.</Text>

      <Text style={styles.label}>Start</Text>
      <View style={styles.row}>
        <Choice label="Match" selected={kind === "match"} onPress={() => setKind("match")} />
        <Choice label="Tournament" selected={kind === "tournament"} onPress={() => setKind("tournament")} />
      </View>

      <Text style={styles.label}>{kind === "tournament" ? "Tournament name" : "Match name"}</Text>
      <Field value={title} onChangeText={setTitle} placeholder={kind === "tournament" ? "Summer Cup" : "Sunday at Gulberg"} />

      <Text style={styles.label}>Ground</Text>
      <Field value={ground} onChangeText={setGround} placeholder="Gulberg ground" />

      <Text style={styles.label}>Team A</Text>
      <Field value={teamA} onChangeText={setTeamA} placeholder="Gulberg XI" />
      <Suggestions teams={saved} onPick={setTeamA} />

      <Text style={styles.label}>Team B</Text>
      <Field value={teamB} onChangeText={setTeamB} placeholder="Model Town" />
      <Suggestions teams={saved} onPick={setTeamB} />

      <Text style={styles.label}>Overs</Text>
      <Field value={oversText} onChangeText={setOversText} placeholder="20" keyboardType="number-pad" />
      <Text style={styles.muted}>{quotaNote(Number(oversText))}</Text>

      <Text style={styles.label}>Toss won by</Text>
      <View style={styles.row}>
        <Choice label={teamA.trim() || "Team A"} selected={tossWonBy === "a"} onPress={() => setTossWonBy("a")} />
        <Choice label={teamB.trim() || "Team B"} selected={tossWonBy === "b"} onPress={() => setTossWonBy("b")} />
      </View>
      <View style={[styles.row, { marginTop: 8 }]}>
        <Choice label="Bat" selected={decision === "bat"} onPress={() => setDecision("bat")} />
        <Choice label="Bowl" selected={decision === "bowl"} onPress={() => setDecision("bowl")} />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={{ marginTop: 18 }}>
        <PrimaryButton label="Name the openers" onPress={submit} />
      </View>
    </Screen>
  );
}

function quotaNote(overs: number) {
  if (!Number.isInteger(overs) || overs < 1 || overs > 50) return "Each bowler bowls one-fifth of the overs. An innings has 10 wickets.";
  const { base, extraSlots } = bowlerQuota(overs);
  const wickets = "An innings has 10 wickets.";
  if (extraSlots === 0) return `Each bowler can bowl ${base} ${base === 1 ? "over" : "overs"}. ${wickets}`;
  if (base === 0) return `${extraSlots} ${extraSlots === 1 ? "bowler bowls" : "bowlers bowl"} 1 over. ${wickets}`;
  const who = extraSlots === 1 ? "One bowler" : `${extraSlots} bowlers`;
  return `${who} can bowl ${base + 1} overs. The rest can bowl ${base}. ${wickets}`;
}

function Suggestions({ teams, onPick }: { teams: SavedTeam[]; onPick: (name: string) => void }) {
  if (!teams.length) return null;
  return (
    <View style={styles.chips}>
      {teams.map((team) => (
        <Pressable key={team.id} onPress={() => onPick(team.name)} style={styles.chip}>
          <Text style={styles.chipText}>{team.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function remember(teams: SavedTeam[], names: string[]) {
  const next = [...teams];
  for (const name of names) {
    if (next.some((team) => team.name.toLowerCase() === name.toLowerCase())) continue;
    next.unshift({ id: crypto.randomUUID(), name });
  }
  return next;
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 36, fontWeight: "600" },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 8 },
  label: { color: colors.muted, fontSize: 13, marginTop: 16, marginBottom: 8 },
  row: { flexDirection: "row", gap: 8 },
  error: { color: colors.wicket, marginTop: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  chip: {
    borderRadius: 999,
    backgroundColor: colors.chip,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipText: { color: colors.ink, fontWeight: "600" },
});
