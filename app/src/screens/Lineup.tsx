import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { displayName, formatRate, oversText, teamName } from "../lib/cricket/format";
import type { InningsView, MatchDoc, TeamId } from "../lib/cricket/types";
import { updateCurrent } from "../store";
import { colors } from "../theme";
import { PrimaryButton, QuietButton, Screen } from "../ui";

export function LineupScreen({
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
      events: [...current.events, { type: "start", innings, strikerId, nonStrikerId, bowlerId }],
    }));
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
          <View style={styles.need}>
            <Text style={styles.needText}>
              {teamName(doc.setup, battingTeam)} need {summary.runs + 1}
            </Text>
          </View>
        </View>
      ) : (
        <View>
          <Text style={styles.title}>Openers</Text>
          <Text style={styles.muted}>
            {teamName(doc.setup, battingTeam)} bat. {teamName(doc.setup, bowlingTeam)} bowl.
          </Text>
        </View>
      )}
      <Picker title="On strike" players={batters} all={doc.players} selected={strikerId} blocked={nonStrikerId} onPick={setStrikerId} />
      <Picker title="Other end" players={batters} all={doc.players} selected={nonStrikerId} blocked={strikerId} onPick={setNonStrikerId} />
      <Picker title="Opening bowler" players={bowlers} all={doc.players} selected={bowlerId} onPick={setBowlerId} />
      <View style={styles.actions}>
        <PrimaryButton label={innings === 1 ? "Start the innings" : "Start the chase"} disabled={!ready} onPress={start} />
        {onEditSquad ? <QuietButton label="Edit squads" onPress={onEditSquad} /> : null}
      </View>
    </Screen>
  );
}

function Picker({
  title,
  players,
  all,
  selected,
  blocked,
  onPick,
}: {
  title: string;
  players: MatchDoc["players"];
  all: MatchDoc["players"];
  selected: string | null;
  blocked?: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <View style={styles.block}>
      <Text style={styles.label}>{title}</Text>
      {players.map((player) => {
        const on = player.id === selected;
        return (
          <Pressable
            key={player.id}
            disabled={player.id === blocked}
            onPress={() => onPick(player.id)}
            style={[styles.person, on && styles.personOn, player.id === blocked && styles.off]}
          >
            <Text style={[styles.name, on && styles.onText]}>{displayName(all, player.id)}</Text>
            <Text style={[styles.phone, on && styles.onSoft]}>{player.phone || "No number"}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 36, fontWeight: "600" },
  muted: { color: colors.muted, marginTop: 8, fontSize: 15 },
  card: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16 },
  kicker: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase" },
  score: { color: colors.ink, fontSize: 48, fontWeight: "600", marginTop: 6 },
  need: { marginTop: 14, backgroundColor: colors.chip, borderRadius: 16, padding: 12 },
  needText: { color: colors.ink, fontWeight: "600", fontSize: 16 },
  block: { marginTop: 18, gap: 8 },
  label: { color: colors.muted, marginBottom: 4 },
  person: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 16, padding: 12 },
  personOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  name: { color: colors.ink, fontWeight: "600", fontSize: 16 },
  phone: { color: colors.muted, marginTop: 2 },
  onText: { color: colors.white },
  onSoft: { color: "rgba(255,255,255,0.7)" },
  off: { opacity: 0.35 },
  actions: { marginTop: 20, gap: 8 },
});
