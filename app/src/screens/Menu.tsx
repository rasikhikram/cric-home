import { useEffect, useState } from "react";
import { Image, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { project } from "../lib/cricket/engine";
import { oversText, resultSentence, teamName } from "../lib/cricket/format";
import type { MatchDoc } from "../lib/cricket/types";
import { exportStore, importStore } from "../store";
import { loadTeams, saveTeams, type SavedTeam } from "../teams";
import { colors } from "../theme";
import { Field, Screen } from "../ui";

export function Menu({
  onManageTeams,
  onResume,
  onNew,
  onHistory,
  onBackup,
  onStorage,
  note,
}: {
  onManageTeams: () => void;
  onResume: () => void;
  onNew: () => void;
  onHistory: () => void;
  onBackup: () => void;
  onStorage: () => void;
  note: string;
}) {
  const actions = [
    ["Manage teams", onManageTeams],
    ["Resume match", onResume],
    ["Start a new match", onNew],
    ["Load history", onHistory],
    ["Backup/Restore", onBackup],
    ["Load match from storage", onStorage],
  ] as const;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.brand} pointerEvents="none">
        <Image source={require("../../assets/logo-mark.png")} style={styles.logo} resizeMode="contain" />
      </View>
      <View style={styles.wrap}>
        <View style={styles.actions}>
          {actions.map(([label, onPress]) => (
            <Pressable key={label} onPress={onPress} style={styles.button}>
              <Text style={styles.label}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {note ? <Text style={styles.note}>{note}</Text> : null}
      </View>
    </SafeAreaView>
  );
}

export function TeamsScreen({ onBack }: { onBack: () => void }) {
  const [teams, setTeams] = useState<SavedTeam[]>([]);
  const [name, setName] = useState("");

  useEffect(() => {
    loadTeams().then(setTeams);
  }, []);

  function persist(next: SavedTeam[]) {
    setTeams(next);
    void saveTeams(next);
  }

  return (
    <Screen onHome={onBack}>
      <Text style={styles.title}>Teams</Text>
      <Text style={styles.help}>Names stay on this phone. A match still starts from the menu.</Text>
      <View style={styles.add}>
        <View style={styles.field}>
          <Field value={name} onChangeText={setName} placeholder="Team name" />
        </View>
        <Pressable
          style={styles.addButton}
          onPress={() => {
            const next = name.trim();
            if (!next) return;
            if (teams.some((team) => team.name.toLowerCase() === next.toLowerCase())) return;
            persist([{ id: crypto.randomUUID(), name: next }, ...teams]);
            setName("");
          }}
        >
          <Text style={styles.addText}>Add</Text>
        </Pressable>
      </View>
      {teams.length === 0 ? <Text style={styles.help}>No teams yet.</Text> : null}
      {teams.map((team) => (
        <View key={team.id} style={styles.row}>
          <Text style={styles.team}>{team.name}</Text>
          <Pressable onPress={() => persist(teams.filter((item) => item.id !== team.id))}>
            <Text style={styles.remove}>Remove</Text>
          </Pressable>
        </View>
      ))}
    </Screen>
  );
}

export function MatchList({
  title,
  matches,
  empty,
  onBack,
  onOpen,
  onRemove,
}: {
  title: string;
  matches: MatchDoc[];
  empty: string;
  onBack: () => void;
  onOpen: (id: string) => void;
  onRemove?: (id: string) => void;
}) {
  return (
    <Screen onHome={onBack}>
      <Text style={styles.title}>{title}</Text>
      {matches.length === 0 ? <Text style={styles.help}>{empty}</Text> : null}
      {matches.map((match) => (
        <View key={match.id} style={styles.row}>
          <Pressable onPress={() => onOpen(match.id)} style={styles.rowMain}>
            <Text style={styles.team}>
              {match.setup.title ? `${match.setup.title} · ` : ""}
              {match.setup.teamA} vs {match.setup.teamB}
            </Text>
            <Text style={styles.help}>{matchLine(match)}</Text>
          </Pressable>
          {onRemove ? (
            <Pressable onPress={() => onRemove(match.id)}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
    </Screen>
  );
}

export function BackupScreen({ onBack }: { onBack: () => void }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");

  return (
    <Screen onHome={onBack}>
      <Text style={styles.title}>Backup</Text>
      <Text style={styles.help}>The backup is the matches saved on this phone. Paste one here to restore it.</Text>
      <Pressable
        style={styles.button}
        onPress={() => {
          const payload = exportStore();
          setText(payload);
          Share.share({ message: payload }).catch(() => {
            setMessage("The backup is in the box. Copy it from there.");
          });
        }}
      >
        <Text style={styles.label}>Share backup</Text>
      </Pressable>
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder="Paste a backup"
        placeholderTextColor="#8A918C"
        multiline
        autoCorrect={false}
        style={styles.paste}
      />
      <Pressable
        style={styles.button}
        onPress={() => {
          const ok = importStore(text.trim());
          setMessage(ok ? "Matches restored." : "That backup could not be read.");
        }}
      >
        <Text style={styles.label}>Restore</Text>
      </Pressable>
      {message ? <Text style={styles.help}>{message}</Text> : null}
    </Screen>
  );
}

function matchLine(doc: MatchDoc) {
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  brand: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "50%",
    marginBottom: 220,
    alignItems: "center",
  },
  wrap: { flex: 1, justifyContent: "center", paddingHorizontal: 22 },
  logo: { width: 132, height: 92 },
  actions: { gap: 14 },
  button: {
    height: 52,
    borderRadius: 6,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: colors.white,
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  note: { color: colors.muted, textAlign: "center", marginTop: 18, lineHeight: 20 },
  title: { color: colors.ink, fontSize: 32, fontWeight: "600" },
  help: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 8 },
  add: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 16 },
  field: { flex: 1 },
  addButton: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  addText: { color: colors.white, fontWeight: "700" },
  row: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  rowMain: { flex: 1 },
  team: { color: colors.ink, fontSize: 17, fontWeight: "600" },
  remove: { color: colors.wicket, fontWeight: "600" },
  paste: {
    marginTop: 16,
    marginBottom: 12,
    minHeight: 120,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.ink,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
