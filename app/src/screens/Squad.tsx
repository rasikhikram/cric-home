import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { teamName, titleCase } from "../lib/cricket/format";
import { newId } from "../lib/id";
import type { MatchDoc, Player, TeamId } from "../lib/cricket/types";
import { updateCurrent } from "../store";
import { colors } from "../theme";
import { Choice, Field, PrimaryButton, QuietButton, Screen } from "../ui";

export function SquadScreen({ doc, onHome }: { doc: MatchDoc; onHome: () => void }) {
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
    const player: Player = { id: newId(), team, name: titleCase(clean), phone: phone.trim() };
    updateCurrent((current) => ({ ...current, players: [...current.players, player] }));
    setName("");
    setPhone("");
    setError("");
  }

  return (
    <Screen onHome={onHome}>
      <Text style={styles.title}>Squads</Text>
      <Text style={styles.muted}>Name on top, number underneath. At least two players a side.</Text>
      <View style={styles.row}>
        {(["a", "b"] as const).map((id) => (
          <Choice key={id} label={teamName(doc.setup, id)} selected={team === id} onPress={() => setTeam(id)} />
        ))}
      </View>
      <View style={styles.form}>
        <Field value={name} onChangeText={setName} placeholder="Player name" />
        <Field value={phone} onChangeText={setPhone} placeholder="03xx xxxxxxx" keyboardType="phone-pad" />
        <QuietButton label={`Add to ${teamName(doc.setup, team)}`} onPress={add} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <View style={styles.list}>
        {side.length === 0 ? <Text style={styles.muted}>No players yet.</Text> : null}
        {side.map((player) => (
          <View key={player.id} style={styles.player}>
            <View>
              <Text style={styles.name}>{titleCase(player.name)}</Text>
              <Text style={styles.phone}>{player.phone || "No number"}</Text>
            </View>
            <Pressable
              onPress={() =>
                updateCurrent((current) => ({
                  ...current,
                  players: current.players.filter((item) => item.id !== player.id),
                }))
              }
            >
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </View>
        ))}
      </View>
      <View style={styles.actions}>
        <PrimaryButton
          label="Pick the openers"
          disabled={!ready}
          onPress={() => updateCurrent((current) => ({ ...current, step: "lineup" }))}
        />
        <QuietButton label="Edit the match" onPress={() => updateCurrent((current) => ({ ...current, step: "setup" }))} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 36, fontWeight: "600" },
  muted: { color: colors.muted, fontSize: 15, lineHeight: 22, marginTop: 8, marginBottom: 12 },
  row: { flexDirection: "row", gap: 8, marginTop: 8 },
  form: { marginTop: 16, gap: 8 },
  error: { color: colors.wicket },
  list: { marginTop: 16, gap: 8 },
  player: {
    backgroundColor: colors.card,
    borderColor: colors.line,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  name: { color: colors.ink, fontSize: 16, fontWeight: "600" },
  phone: { color: colors.muted, marginTop: 2 },
  remove: { color: colors.wicket, fontWeight: "600" },
  actions: { marginTop: 20, gap: 8 },
});
