import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { formatRate, oversText, teamName, titleCase } from "../lib/cricket/format";
import { newId } from "../lib/id";
import type { InningsView, MatchDoc, Player, TeamId } from "../lib/cricket/types";
import { updateCurrent } from "../store";
import { colors } from "../theme";
import { Field, PrimaryButton, Screen } from "../ui";

export function CreaseScreen({
  doc,
  innings,
  battingTeam,
  bowlingTeam,
  summary,
  onHome,
}: {
  doc: MatchDoc;
  innings: 1 | 2;
  battingTeam: TeamId;
  bowlingTeam: TeamId;
  summary?: InningsView | null;
  onHome: () => void;
}) {
  const [striker, setStriker] = useState("");
  const [nonStriker, setNonStriker] = useState("");
  const [bowler, setBowler] = useState("");
  const [error, setError] = useState("");
  const batters = doc.players.filter((player) => player.team === battingTeam);
  const bowlers = doc.players.filter((player) => player.team === bowlingTeam);

  function start() {
    const strikeName = striker.trim();
    const otherName = nonStriker.trim();
    const bowlerName = bowler.trim();
    if (!strikeName || !otherName || !bowlerName) {
      setError("Both openers and the bowler need a name.");
      return;
    }
    if (strikeName.toLowerCase() === otherName.toLowerCase()) {
      setError("The openers need two different names.");
      return;
    }
    try {
      updateCurrent((current) => {
        const players = [...current.players];
        const strikerId = idFor(players, strikeName, battingTeam);
        const nonStrikerId = idFor(players, otherName, battingTeam);
        const bowlerId = idFor(players, bowlerName, bowlingTeam);
        return {
          ...current,
          players,
          step: "lineup",
          events: [...current.events, { type: "start", innings, strikerId, nonStrikerId, bowlerId }],
        };
      });
    } catch {
      setError("Could not start scoring. Try the names again.");
    }
  }

  return (
    <Screen onHome={onHome}>
      {summary ? (
        <View style={styles.card}>
          <Text style={styles.kicker}>{teamName(doc.setup, summary.battingTeam)} · 1st innings</Text>
          <Text style={styles.score}>
            {summary.runs}/{summary.wickets}
          </Text>
          <Text style={styles.muted}>
            {oversText(summary.legalBalls, doc.setup.ballsPerOver)} ov · CRR {formatRate(summary.crr)}
          </Text>
          <Text style={styles.need}>
            {teamName(doc.setup, battingTeam)} need {summary.runs + 1}
          </Text>
        </View>
      ) : (
        <View>
          <Text style={styles.title}>Openers</Text>
          <Text style={styles.muted}>
            {teamName(doc.setup, battingTeam)} bat. {teamName(doc.setup, bowlingTeam)} bowl. Names go in as they walk out.
          </Text>
        </View>
      )}

      <Text style={styles.label}>Striker</Text>
      <Field value={striker} onChangeText={setStriker} placeholder="On strike" />
      <Names players={batters} onPick={setStriker} />

      <Text style={styles.label}>Non-striker</Text>
      <Field value={nonStriker} onChangeText={setNonStriker} placeholder="Other end" />
      <Names players={batters} onPick={setNonStriker} />

      <Text style={styles.label}>Bowler</Text>
      <Field value={bowler} onChangeText={setBowler} placeholder="First bowler" />
      <Names players={bowlers} onPick={setBowler} />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      <View style={styles.action}>
        <PrimaryButton label={innings === 1 ? "Start scoring" : "Start the chase"} onPress={start} />
      </View>
    </Screen>
  );
}

function idFor(players: Player[], name: string, team: TeamId) {
  const found = players.find((player) => player.team === team && player.name.toLowerCase() === name.toLowerCase());
  if (found) return found.id;
  const id = newId();
  players.push({ id, team, name: titleCase(name), phone: "" });
  return id;
}

function Names({ players, onPick }: { players: Player[]; onPick: (name: string) => void }) {
  if (!players.length) return null;
  return (
    <View style={styles.chips}>
      {players.map((player) => (
        <Pressable key={player.id} onPress={() => onPick(player.name)} style={styles.chip}>
          <Text style={styles.chipText}>{titleCase(player.name)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 36, fontWeight: "600" },
  muted: { color: colors.muted, marginTop: 8, fontSize: 15, lineHeight: 22 },
  label: { color: colors.muted, fontSize: 13, marginTop: 16, marginBottom: 8 },
  action: { marginTop: 22 },
  error: { color: colors.wicket, marginTop: 12 },
  card: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16 },
  kicker: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase" },
  score: { color: colors.ink, fontSize: 48, fontWeight: "600", marginTop: 6 },
  need: { color: colors.ink, fontWeight: "600", marginTop: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  chip: { borderRadius: 999, backgroundColor: colors.chip, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { color: colors.ink, fontWeight: "600" },
});
