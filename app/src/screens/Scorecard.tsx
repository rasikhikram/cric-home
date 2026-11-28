import { StyleSheet, Text, View } from "react-native";
import {
  displayName,
  economy,
  formatRate,
  formatStrike,
  fowText,
  howOut,
  oversText,
  resultSentence,
  titleCase,
  teamName,
  tossLine,
} from "../lib/cricket/format";
import type { InningsView, MatchDoc, MatchView } from "../lib/cricket/types";
import { colors } from "../theme";

export function Scorecard({ doc, view }: { doc: MatchDoc; view: MatchView }) {
  return (
    <View style={styles.wrap}>
      {doc.setup.title ? (
        <Text style={styles.toss}>
          {doc.setup.kind === "tournament" ? "Tournament" : "Match"} · {titleCase(doc.setup.title)}
          {doc.setup.ground ? ` · ${titleCase(doc.setup.ground)}` : ""}
        </Text>
      ) : null}
      <Text style={styles.toss}>{tossLine(doc.setup)}</Text>
      {view.result ? <Text style={styles.result}>{resultSentence(doc.setup, view.result)}</Text> : null}
      {view.innings1 ? <InningsCard doc={doc} innings={view.innings1} /> : null}
      {view.innings2 ? <InningsCard doc={doc} innings={view.innings2} /> : null}
    </View>
  );
}

function InningsCard({ doc, innings }: { doc: MatchDoc; innings: InningsView }) {
  const per = doc.setup.ballsPerOver;
  const extras = innings.extras;
  const bits = [
    extras.bye ? `b ${extras.bye}` : "",
    extras.legBye ? `lb ${extras.legBye}` : "",
    extras.wide ? `w ${extras.wide}` : "",
    extras.noBall ? `nb ${extras.noBall}` : "",
  ].filter(Boolean);

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>
        {teamName(doc.setup, innings.battingTeam)} · {innings.index === 1 ? "1st" : "2nd"}
      </Text>
      <View style={styles.head}>
        <Text style={styles.score}>
          {innings.runs}/{innings.wickets}
        </Text>
        <Text style={styles.muted}>
          {oversText(innings.legalBalls, per)} ov{innings.reason === "declared" ? " · declared" : innings.reason === "given" ? " · entered" : ""}
        </Text>
      </View>
      {innings.batters.length === 0 && innings.reason === "given" ? (
        <Text style={styles.meta}>Entered score. No ball-by-ball card.</Text>
      ) : null}
      {innings.batters.map((batter) => (
        <View key={batter.id} style={styles.line}>
          <View style={styles.flex}>
            <Text style={styles.name}>
              {displayName(doc.players, batter.id)}
              {batter.onStrike ? " *" : ""}
            </Text>
            <Text style={styles.small}>{howOut(batter.status, batter.dismissal, doc.players)}</Text>
            <Text style={styles.small}>{doc.players.find((player) => player.id === batter.id)?.phone}</Text>
          </View>
          <Text style={styles.figures}>
            {batter.runs} ({batter.balls})
          </Text>
          <Text style={styles.small}>
            4s {batter.fours} · 6s {batter.sixes}
            {"\n"}SR {formatStrike(batter.runs, batter.balls)}
          </Text>
        </View>
      ))}
      <Text style={styles.meta}>
        Extras {extras.total}
        {bits.length ? ` (${bits.join(", ")})` : ""}
      </Text>
      {innings.didNotBat.length ? (
        <Text style={styles.meta}>Did not bat: {innings.didNotBat.map((id) => displayName(doc.players, id)).join(", ")}</Text>
      ) : null}
      {innings.fow.length ? (
        <Text style={styles.meta}>Fall of wickets: {innings.fow.map((fow) => fowText(fow, doc.players, per)).join(", ")}</Text>
      ) : null}
      {innings.bowlers.map((bowler) => (
        <View key={bowler.id} style={styles.line}>
          <Text style={[styles.name, styles.flex]}>{displayName(doc.players, bowler.id)}</Text>
          <Text style={styles.figures}>
            {oversText(bowler.balls, per)}-{bowler.maidens}-{bowler.runs}-{bowler.wickets}
          </Text>
          <Text style={styles.small}>Econ {formatRate(economy(bowler.runs, bowler.balls))}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  toss: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  result: { color: colors.ink, fontSize: 28, fontWeight: "600" },
  card: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.line, padding: 16, gap: 8 },
  kicker: { color: colors.muted, fontSize: 12, letterSpacing: 1, textTransform: "uppercase" },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  score: { color: colors.ink, fontSize: 36, fontWeight: "600" },
  muted: { color: colors.muted },
  line: { flexDirection: "row", gap: 8, alignItems: "flex-start", borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  flex: { flex: 1 },
  name: { color: colors.ink, fontWeight: "600" },
  small: { color: colors.muted, fontSize: 12, marginTop: 2 },
  figures: { color: colors.ink, fontVariant: ["tabular-nums"], fontWeight: "600" },
  meta: { color: colors.muted, fontSize: 13, lineHeight: 18 },
});
