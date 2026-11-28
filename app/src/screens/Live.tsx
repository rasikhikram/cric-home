import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, Vibration, View } from "react-native";
import { bowlerIsCapped, oversCharged, project } from "../lib/cricket/engine";
import {
  displayName,
  titleCase,
  economy,
  figures,
  formatRate,
  formatStrike,
  needLine,
  oversText,
  teamName,
} from "../lib/cricket/format";
import type { ExtraKind, InningsView, MatchDoc, MatchEvent, Player, TeamId, Token, TokenKind, WicketKind } from "../lib/cricket/types";
import { newId } from "../lib/id";
import { updateCurrent } from "../store";
import { colors } from "../theme";
import { Choice, Field, PrimaryButton, QuietButton, Screen, Sheet, useScrollAboveKeyboard } from "../ui";
import { Scorecard } from "./Scorecard";

type SheetName = "wide" | "noball" | "bye" | "legbye" | "wicket" | "more" | "card" | "add" | "retire" | "replace";

const wicketLabels: { kind: WicketKind; label: string }[] = [
  { kind: "bowled", label: "Bowled" },
  { kind: "caught", label: "Caught" },
  { kind: "lbw", label: "LBW" },
  { kind: "hitwicket", label: "Hit wicket" },
  { kind: "stumped", label: "Stumped" },
  { kind: "runout", label: "Run out" },
];

export function LiveScreen({ doc, onHome }: { doc: MatchDoc; onHome: () => void }) {
  const view = project(doc);
  const innings = view.current === 2 ? view.innings2 : view.innings1;
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [dismissedLimit, setDismissedLimit] = useState<string | null>(null);
  const bowlerScroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useScrollAboveKeyboard(bowlerScroll, Boolean(innings?.needsBowler));
  if (!innings || view.phase !== "live") return null;

  const per = doc.setup.ballsPerOver;
  const limitKey = innings.limitBowlerId ? `${innings.index}:${innings.limitBowlerId}:${innings.legalBalls}` : null;
  const limitBowler = innings.bowlers.find((item) => item.id === innings.limitBowlerId);
  const striker = creaseBatter(innings, doc.players, innings.strikerId);
  const nonStriker = creaseBatter(innings, doc.players, innings.nonStrikerId);
  const bowler = innings.bowlers.find((item) => item.id === innings.bowlerId);
  const overBalls = innings.thisOver.length ? innings.thisOver : (innings.previousOvers.at(-1) ?? []);
  const overRuns = innings.thisOver.reduce((sum, token) => sum + token.runs, 0);

  function push(event: MatchEvent) {
    updateCurrent((current) => ({ ...current, events: [...current.events, event] }));
    try {
      Vibration.vibrate(10);
    } catch {
      // A missing vibrate permission must not close the scoring screen.
    }
    setSheet(null);
    setConfirmEnd(false);
  }

  return (
    <Screen
      onHome={onHome}
      scroll={false}
      showOptions={false}
      action={
        <Pressable onPress={() => setSheet("card")} style={styles.scorecard}>
          <Text style={styles.scorecardText}>Scorecard</Text>
        </Pressable>
      }
      footer={
        innings.needsBatter ? (
          <ArrivePanel doc={doc} innings={innings} onPick={(playerId) => push({ type: "batter", innings: innings.index, playerId })} />
        ) : innings.needsBowler ? null : (
          <Pad
            freeHit={innings.freeHit}
            onRun={(runs) => push({ type: "ball", innings: innings.index, runs })}
            onSheet={setSheet}
            onUndo={() => updateCurrent((current) => ({ ...current, events: current.events.slice(0, -1) }))}
            onSwap={() => push({ type: "swap", innings: innings.index })}
          />
        )
      }
    >
      <View style={styles.flex}>
      <ScrollView style={innings.needsBowler ? styles.scoreHold : styles.flex} contentContainerStyle={styles.scroll}>
        <View style={styles.card}>
          {doc.setup.title ? (
            <Text style={styles.kicker} numberOfLines={1}>
              {titleCase(doc.setup.title)}
              {doc.setup.ground ? ` · ${titleCase(doc.setup.ground)}` : ""}
            </Text>
          ) : null}
          <View style={styles.between}>
            <Text style={styles.kicker} numberOfLines={1}>{teamName(doc.setup, innings.battingTeam)}</Text>
            <Text style={styles.kicker}>{innings.index === 1 ? "1st" : "2nd"}</Text>
          </View>
          <View style={styles.between}>
            <Text style={styles.score}>{innings.runs}/{innings.wickets}</Text>
            <Text style={styles.overs}>{oversText(innings.legalBalls, per)}</Text>
          </View>
          {innings.target != null && innings.needed != null ? (
            <View style={styles.need}>
              <Text style={styles.needTitle}>{needLine(innings.needed, innings.ballsLeft)}</Text>
              <Text style={styles.needMeta}>
                RRR {formatRate(innings.rrr)} · CRR {formatRate(innings.crr)} · {innings.wicketsLeft} {innings.wicketsLeft === 1 ? "wicket" : "wickets"} left
              </Text>
            </View>
          ) : (
            <Text style={styles.meta}>
              CRR {formatRate(innings.crr)}
              {innings.projected != null ? ` · Projected ${innings.projected}` : ""}
            </Text>
          )}
          <View style={styles.block}>
            <BatterLine name={striker.name} runs={striker.runs} balls={striker.balls} strike />
            <BatterLine name={nonStriker.name} runs={nonStriker.runs} balls={nonStriker.balls} />
            <Text style={styles.meta}>Partnership {innings.partnership.runs} ({innings.partnership.balls}) · Extras {innings.extras.total}</Text>
          </View>
          <View style={styles.block}>
            {bowler && innings.bowlerId ? (
              <View style={styles.between}>
                <Text style={styles.name}>{displayName(doc.players, innings.bowlerId)}</Text>
                <Text style={styles.meta}>
                  {figures(bowler.balls, bowler.maidens, bowler.runs, bowler.wickets, per)} · {formatRate(economy(bowler.runs, bowler.balls))}
                </Text>
              </View>
            ) : null}
            <View style={styles.balls}>
              <Text style={styles.kicker}>{innings.thisOver.length ? `This over · ${overRuns}` : "Last over"}</Text>
              <View style={styles.ballRow}>
                {overBalls.length === 0 ? <Text style={styles.meta}>—</Text> : null}
                {overBalls.map((token, index) => (
                  <Text key={`${token.label}-${index}`} style={[styles.chip, chipStyle(token.kind)]}>{token.label}</Text>
                ))}
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
      {innings.needsBowler ? (
        <ScrollView ref={bowlerScroll} style={styles.flex} contentContainerStyle={styles.bowlerStage} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
          <BowlerPanel doc={doc} innings={innings} onPick={(bowlerId) => push({ type: "bowler", innings: innings.index, bowlerId })} onEnd={() => push({ type: "declare", innings: innings.index })} />
        </ScrollView>
      ) : null}

      {limitKey && limitKey !== dismissedLimit && innings.limitBowlerId ? (
        <LimitPopup
          name={displayName(doc.players, innings.limitBowlerId)}
          overs={oversCharged(limitBowler?.balls ?? 0, per)}
          onClose={() => setDismissedLimit(limitKey)}
        />
      ) : null}

      {sheet === "wide" ? <RunSheet title="Wide" hint="1 extra is already added. How many did they run?" runs={[0, 1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => push({ type: "ball", innings: innings.index, runs, extra: "wide" })} /> : null}
      {sheet === "bye" ? <RunSheet title="Bye" hint="Runs taken as byes." runs={[1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => push({ type: "ball", innings: innings.index, runs, extra: "bye" })} /> : null}
      {sheet === "legbye" ? <RunSheet title="Leg bye" hint="Runs taken as leg byes." runs={[1, 2, 3, 4]} onClose={() => setSheet(null)} onPick={(runs) => push({ type: "ball", innings: innings.index, runs, extra: "legbye" })} /> : null}
      {sheet === "noball" ? <NoBallSheet index={innings.index} onClose={() => setSheet(null)} onScore={push} /> : null}
      {sheet === "wicket" ? <WicketSheet doc={doc} innings={innings} onClose={() => setSheet(null)} onScore={push} /> : null}
      {sheet === "card" ? (
        <Sheet title="Scorecard" full onClose={() => setSheet(null)}>
          <Scorecard doc={doc} view={view} />
        </Sheet>
      ) : null}
      {sheet === "more" ? (
        <Sheet title="More" onClose={() => { setSheet(null); setConfirmEnd(false); }}>
          <QuietButton label="Retire a batter" onPress={() => setSheet("retire")} />
          <QuietButton label="Change bowler" onPress={() => setSheet("replace")} />
          <QuietButton label="Add a player" onPress={() => setSheet("add")} />
          <QuietButton label={confirmEnd ? "Close the innings now" : "End innings"} danger onPress={() => (confirmEnd ? push({ type: "declare", innings: innings.index }) : setConfirmEnd(true))} />
        </Sheet>
      ) : null}
      {sheet === "replace" ? (
        <Sheet title="Change bowler" onClose={() => setSheet(null)}>
          <BowlerChoices doc={doc} innings={innings} onPick={(bowlerId) => push({ type: "bowler", innings: innings.index, bowlerId })} />
        </Sheet>
      ) : null}
      {sheet === "add" ? (
        <Sheet title="Add a player" onClose={() => setSheet(null)}>
          <AddPlayer
            teams={[
              { id: innings.battingTeam, name: teamName(doc.setup, innings.battingTeam) },
              { id: innings.bowlingTeam, name: teamName(doc.setup, innings.bowlingTeam) },
            ]}
            onAdd={(team, name, phone) => {
              addPlayer(team, name, phone);
              setSheet(null);
            }}
          />
        </Sheet>
      ) : null}
      {sheet === "retire" ? <RetireSheet doc={doc} innings={innings} onClose={() => setSheet(null)} onScore={push} /> : null}
      </View>
    </Screen>
  );
}

function Pad({
  freeHit,
  onRun,
  onSheet,
  onUndo,
  onSwap,
}: {
  freeHit: boolean;
  onRun: (runs: number) => void;
  onSheet: (sheet: SheetName) => void;
  onUndo: () => void;
  onSwap: () => void;
}) {
  return (
    <View style={styles.pad}>
      {freeHit ? <Text style={styles.free}>Free hit · only a run out</Text> : null}
      <View style={styles.grid}>
        {[0, 1, 2, 3, 4, 6].map((runs) => (
          <Pressable key={runs} onPress={() => onRun(runs)} style={[styles.key, (runs === 4 || runs === 6) && styles.keyInk]}>
            <Text style={[styles.keyText, (runs === 4 || runs === 6) && styles.keyTextOn]}>{runs}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.grid4}>
        <Pressable onPress={() => onSheet("wide")} style={styles.extra}><Text style={styles.extraText}>Wd</Text></Pressable>
        <Pressable onPress={() => onSheet("noball")} style={styles.extra}><Text style={styles.extraText}>Nb</Text></Pressable>
        <Pressable onPress={() => onSheet("bye")} style={styles.extra}><Text style={styles.extraText}>Bye</Text></Pressable>
        <Pressable onPress={() => onSheet("legbye")} style={styles.extra}><Text style={styles.extraText}>Lb</Text></Pressable>
      </View>
      <View style={styles.grid2}>
        <Pressable onPress={() => onSheet("wicket")} style={styles.wicket}><Text style={styles.keyTextOn}>Wicket</Text></Pressable>
        <Pressable onPress={onUndo} style={styles.undo}><Text style={styles.keyText}>Undo</Text></Pressable>
      </View>
      <View style={styles.grid3}>
        <Pressable onPress={() => onRun(5)} style={styles.small}><Text style={styles.smallText}>5</Text></Pressable>
        <Pressable onPress={onSwap} style={styles.small}><Text style={styles.smallText}>Swap strike</Text></Pressable>
        <Pressable onPress={() => onSheet("more")} style={styles.small}><Text style={styles.smallText}>More</Text></Pressable>
      </View>
    </View>
  );
}

function BatterLine({ name, runs, balls, strike = false }: { name: string; runs: number; balls: number; strike?: boolean }) {
  return (
    <View style={styles.between}>
      <Text style={styles.name} numberOfLines={1}>{strike ? "● " : ""}{name}</Text>
      <Text style={styles.figures}>{runs} ({balls})  {formatStrike(runs, balls)}</Text>
    </View>
  );
}

function RunSheet({ title, hint, runs, onPick, onClose }: { title: string; hint: string; runs: number[]; onPick: (runs: number) => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <Text style={styles.meta}>{hint}</Text>
      <View style={styles.rowWrap}>
        {runs.map((value) => (
          <Pressable key={value} onPress={() => onPick(value)} style={styles.run}>
            <Text style={styles.keyTextOn}>{value}</Text>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

function NoBallSheet({ index, onScore, onClose }: { index: 1 | 2; onScore: (event: MatchEvent) => void; onClose: () => void }) {
  const [source, setSource] = useState<"bat" | "bye" | "legbye">("bat");
  return (
    <Sheet title="No ball" onClose={onClose}>
      <Text style={styles.meta}>1 extra is added. The next ball is a free hit.</Text>
      <View style={styles.rowWrap}>
        <Choice label="Off the bat" selected={source === "bat"} onPress={() => setSource("bat")} />
        <Choice label="Bye" selected={source === "bye"} onPress={() => setSource("bye")} />
        <Choice label="Leg bye" selected={source === "legbye"} onPress={() => setSource("legbye")} />
      </View>
      <View style={styles.rowWrap}>
        {[0, 1, 2, 3, 4, 6].map((runs) => (
          <Pressable key={runs} onPress={() => onScore({ type: "ball", innings: index, runs, extra: "noball", byeOrLeg: source === "bat" ? undefined : source })} style={styles.run}>
            <Text style={styles.keyTextOn}>{runs}</Text>
          </Pressable>
        ))}
      </View>
    </Sheet>
  );
}

function WicketSheet({ doc, innings, onScore, onClose }: { doc: MatchDoc; innings: InningsView; onScore: (event: MatchEvent) => void; onClose: () => void }) {
  const [delivery, setDelivery] = useState<"fair" | "wide" | "noball">("fair");
  const [kind, setKind] = useState<WicketKind | null>(innings.freeHit ? "runout" : null);
  const [fielderId, setFielderId] = useState<string | null>(null);
  const [fielderName, setFielderName] = useState("");
  const [outId, setOutId] = useState<string | null>(innings.strikerId);
  const [runs, setRuns] = useState(0);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const allowed = kindsFor(delivery, innings.freeHit);
  const needsFielder = kind === "caught" || kind === "stumped" || kind === "runout";
  const askRuns = kind === "runout" || delivery === "wide";
  const lastBall = delivery !== "wide" && innings.ballsLeft <= 1;
  const closes = innings.wicketsLeft <= 1 || lastBall;
  const namedWaiting = innings.waitingIds.length > 0;
  const typedFielder = fielderName.trim();
  const ready = Boolean(kind && outId && (!needsFielder || fielderId || typedFielder) && (closes || !namedWaiting || incomingId));
  const fielders = doc.players.filter((player) => player.team === innings.bowlingTeam);

  function chooseDelivery(next: "fair" | "wide" | "noball") {
    setDelivery(next);
    const nextKinds = kindsFor(next, innings.freeHit);
    setKind((current) => (current && nextKinds.includes(current) ? current : innings.freeHit || next === "noball" ? "runout" : null));
    setFielderId(null);
    setFielderName("");
    setRuns(0);
  }

  return (
    <Sheet title="Wicket" onClose={onClose}>
      {innings.freeHit ? <Text style={styles.freeText}>Free hit. Only a run out stands.</Text> : null}
      <View style={styles.rowWrap}>
        <Choice label="Fair ball" selected={delivery === "fair"} onPress={() => chooseDelivery("fair")} />
        <Choice label="Wide" selected={delivery === "wide"} onPress={() => chooseDelivery("wide")} />
        <Choice label="No ball" selected={delivery === "noball"} onPress={() => chooseDelivery("noball")} />
      </View>
      <View style={styles.rowWrap}>
        {wicketLabels.filter((item) => allowed.includes(item.kind)).map((item) => (
          <Pressable key={item.kind} onPress={() => { setKind(item.kind); setFielderId(null); setFielderName(""); }} style={[styles.tag, kind === item.kind && styles.tagOut]}>
            <Text style={[styles.tagText, kind === item.kind && styles.tagTextOn]}>{item.label}</Text>
          </Pressable>
        ))}
      </View>
      {kind === "runout" ? (
        <View style={styles.rowWrap}>
          {[innings.strikerId, innings.nonStrikerId].filter((id): id is string => Boolean(id)).map((id) => (
            <Choice key={id} label={`${displayName(doc.players, id)}${id === innings.strikerId ? " · strike" : ""}`} selected={outId === id} onPress={() => setOutId(id)} />
          ))}
        </View>
      ) : null}
      {askRuns ? (
        <View>
          <Text style={styles.meta}>{delivery === "wide" ? "Runs taken, besides the wide" : "Runs completed"}</Text>
          <View style={styles.rowWrap}>
            {[0, 1, 2, 3].map((value) => (
              <Choice key={value} label={String(value)} selected={runs === value} onPress={() => setRuns(value)} />
            ))}
          </View>
        </View>
      ) : null}
      {needsFielder ? (
        <View style={styles.stack}>
          <Text style={styles.meta}>{kind === "caught" ? "Catcher" : kind === "stumped" ? "Keeper" : "Fielder"}</Text>
          <Field
            value={fielderName}
            onChangeText={(value) => {
              setFielderName(value);
              setFielderId(null);
            }}
            placeholder={kind === "caught" ? "Catcher name" : kind === "stumped" ? "Keeper name" : "Fielder name"}
          />
          {fielders.filter((player) => kind !== "stumped" || player.id !== innings.bowlerId).map((player) => (
            <Choice
              key={player.id}
              label={kind === "caught" && player.id === innings.bowlerId ? "Caught & bowled" : displayName(doc.players, player.id)}
              selected={fielderId === player.id && !typedFielder}
              onPress={() => {
                setFielderId(player.id);
                setFielderName("");
              }}
            />
          ))}
        </View>
      ) : null}
      {closes ? <Text style={styles.meta}>This closes the innings.</Text> : namedWaiting ? (
        <View style={styles.stack}>
          <Text style={styles.meta}>Next batter</Text>
          {waitingPlayers(doc, innings).map((player) => (
            <Choice key={player.id} label={displayName(doc.players, player.id)} selected={incomingId === player.id} onPress={() => setIncomingId(player.id)} />
          ))}
        </View>
      ) : (
        <Text style={styles.meta}>Type the next batsman after this wicket.</Text>
      )}
      <PrimaryButton
        label="Confirm wicket"
        disabled={!ready}
        onPress={() => {
          if (!kind || !outId) return;
          const extra: ExtraKind | undefined = delivery === "wide" ? "wide" : delivery === "noball" ? "noball" : undefined;
          let namedFielder = fielderId ?? undefined;
          if (needsFielder && typedFielder) {
            namedFielder = newId();
            const playerId = namedFielder;
            updateCurrent((current) => ({
              ...current,
              players: [...current.players, { id: playerId, team: innings.bowlingTeam, name: titleCase(typedFielder), phone: "" }],
            }));
          }
          onScore({
            type: "ball",
            innings: innings.index,
            runs: askRuns ? runs : 0,
            extra,
            wicket: { kind, outId, fielderId: namedFielder },
            incomingId: closes ? undefined : incomingId ?? undefined,
          });
        }}
      />
    </Sheet>
  );
}

function RetireSheet({ doc, innings, onScore, onClose }: { doc: MatchDoc; innings: InningsView; onScore: (event: MatchEvent) => void; onClose: () => void }) {
  const ends = [innings.strikerId, innings.nonStrikerId].filter((id): id is string => Boolean(id));
  const [playerId, setPlayerId] = useState(ends[0] ?? "");
  const [hurt, setHurt] = useState(true);
  const [incomingId, setIncomingId] = useState<string | null>(null);
  const waiting = waitingPlayers(doc, innings);
  const ready = Boolean(playerId && (waiting.length === 0 || incomingId));
  return (
    <Sheet title="Retire" onClose={onClose}>
      <View style={styles.rowWrap}>
        {ends.map((id) => (
          <Choice key={id} label={displayName(doc.players, id)} selected={playerId === id} onPress={() => setPlayerId(id)} />
        ))}
      </View>
      <View style={styles.rowWrap}>
        <Choice label="Retired hurt" selected={hurt} onPress={() => setHurt(true)} />
        <Choice label="Retired out" selected={!hurt} onPress={() => setHurt(false)} />
      </View>
      {waiting.length === 0 ? <Text style={styles.meta}>The next name can be typed when he walks in.</Text> : (
        <View style={styles.stack}>
          <Text style={styles.meta}>Next batter</Text>
          {waiting.map((player) => (
            <Choice key={player.id} label={displayName(doc.players, player.id)} selected={incomingId === player.id} onPress={() => setIncomingId(player.id)} />
          ))}
        </View>
      )}
      <PrimaryButton
        label="Confirm"
        disabled={!ready}
        onPress={() => onScore({ type: "retire", innings: innings.index, playerId, hurt, incomingId: incomingId ?? undefined })}
      />
    </Sheet>
  );
}

function ArrivePanel({ doc, innings, onPick }: { doc: MatchDoc; innings: InningsView; onPick: (id: string) => void }) {
  const [name, setName] = useState("");
  const waiting = waitingPlayers(doc, innings);
  return (
    <View style={styles.panel}>
      <Text style={styles.name}>Next batsman</Text>
      <Field value={name} onChangeText={setName} placeholder="Batsman name" />
      <PrimaryButton
        label="Send him in"
        disabled={!name.trim()}
        onPress={() => {
          const id = newId();
          updateCurrent((current) => ({
            ...current,
            players: [...current.players, { id, team: innings.battingTeam, name: titleCase(name.trim()), phone: "" }],
          }));
          onPick(id);
          setName("");
        }}
      />
      {waiting.map((player) => (
        <Pressable key={player.id} onPress={() => onPick(player.id)} style={styles.panelRow}>
          <Text style={styles.name}>{displayName(doc.players, player.id)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function BowlerPanel({ doc, innings, onPick, onEnd }: { doc: MatchDoc; innings: InningsView; onPick: (id: string) => void; onEnd: () => void }) {
  const [name, setName] = useState("");
  return (
    <View style={styles.bowlerCard}>
      <Text style={styles.bowlerTitle}>Next bowler</Text>
      <Text style={styles.bowlerHint}>Type the new bowler. Anyone who can bowl again is listed under the field.</Text>
      <Field value={name} onChangeText={setName} placeholder="Bowler name" />
      <PrimaryButton
        label="Bring him on"
        disabled={!name.trim()}
        onPress={() => {
          const id = newId();
          updateCurrent((current) => ({
            ...current,
            players: [...current.players, { id, team: innings.bowlingTeam, name: titleCase(name.trim()), phone: "" }],
          }));
          onPick(id);
          setName("");
        }}
      />
      <BowlerChoices doc={doc} innings={innings} onPick={onPick} />
      <Pressable onPress={onEnd} style={styles.endInnings}>
        <Text style={styles.endInningsText}>End innings</Text>
      </Pressable>
    </View>
  );
}

function BowlerChoices({ doc, innings, onPick }: { doc: MatchDoc; innings: InningsView; onPick: (id: string) => void }) {
  const per = doc.setup.ballsPerOver;
  return (
    <View style={styles.bowlerList}>
      {doc.players.filter((player) => player.team === innings.bowlingTeam).map((player) => {
        const reason = bowlerBlock(doc, innings, player.id);
        const bowled = innings.bowlers.find((bowler) => bowler.id === player.id);
        return (
          <Pressable key={player.id} disabled={Boolean(reason)} onPress={() => onPick(player.id)} style={[styles.panelRow, styles.bowlerRow, reason ? styles.off : null]}>
            <Text style={styles.name}>{displayName(doc.players, player.id)}</Text>
            <Text style={styles.meta}>{reason ?? (bowled ? figures(bowled.balls, bowled.maidens, bowled.runs, bowled.wickets, per) : "Yet to bowl")}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AddPlayer({ teams, onAdd }: { teams: { id: TeamId; name: string }[]; onAdd: (team: TeamId, name: string, phone: string) => void }) {
  const [team, setTeam] = useState<TeamId>(teams[0]?.id ?? "a");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  return (
    <View style={styles.stack}>
      {teams.length > 1 ? (
        <View style={styles.rowWrap}>
          {teams.map((item) => (
            <Choice key={item.id} label={item.name} selected={team === item.id} onPress={() => setTeam(item.id)} />
          ))}
        </View>
      ) : null}
      <Field value={name} onChangeText={setName} placeholder="Player name" />
      <Field value={phone} onChangeText={setPhone} placeholder="Number" keyboardType="phone-pad" />
      <QuietButton
        label="Add player"
        onPress={() => {
          if (!name.trim()) return;
          onAdd(team, name.trim(), phone.trim());
          setName("");
          setPhone("");
        }}
      />
    </View>
  );
}

function creaseBatter(innings: InningsView, players: Player[], id: string | null) {
  const batter = innings.batters.find((item) => item.id === id);
  return { name: id ? displayName(players, id) : "—", runs: batter?.runs ?? 0, balls: batter?.balls ?? 0 };
}

function waitingPlayers(doc: MatchDoc, innings: InningsView) {
  return innings.waitingIds
    .map((id) => doc.players.find((player) => player.id === id))
    .filter((player): player is Player => Boolean(player));
}

function kindsFor(delivery: "fair" | "wide" | "noball", freeHit: boolean): WicketKind[] {
  if (freeHit || delivery === "noball") return ["runout"];
  if (delivery === "wide") return ["stumped", "hitwicket", "runout"];
  return ["bowled", "caught", "lbw", "hitwicket", "stumped", "runout"];
}

function LimitPopup({ name, overs, onClose }: { name: string; overs: number; onClose: () => void }) {
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.popupWrap}>
        <View style={styles.popup}>
          <Text style={styles.popupTitle}>{name}</Text>
          <Text style={styles.popupBody}>
            Over limit is finished. {overs} {overs === 1 ? "over" : "overs"} bowled.
          </Text>
          <PrimaryButton label="OK" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function bowlerBlock(doc: MatchDoc, innings: InningsView, playerId: string) {
  if (bowlerIsCapped(innings.bowlers, playerId, doc.setup.overs, doc.setup.ballsPerOver)) return "Over limit";
  if (playerId === innings.lastBowlerId) return "Bowled the last over";
  if (!innings.needsBowler && playerId === innings.bowlerId) return "Bowling now";
  return null;
}

function addPlayer(team: TeamId, name: string, phone: string) {
  updateCurrent((current) => ({
    ...current,
    players: [...current.players, { id: newId(), team, name: titleCase(name.trim()), phone }],
  }));
}

function chipStyle(kind: TokenKind) {
  if (kind === "four" || kind === "six") return { backgroundColor: colors.ink, color: colors.white };
  if (kind === "wicket") return { backgroundColor: colors.wicket, color: colors.white };
  if (kind === "wide" || kind === "noball" || kind === "bye" || kind === "legbye") return { backgroundColor: colors.chip, color: colors.extra };
  return { backgroundColor: colors.card, color: colors.ink, borderWidth: 1, borderColor: colors.line };
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 12 },
  scoreHold: { flexGrow: 0, flexShrink: 0 },
  bowlerStage: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 16, paddingBottom: 20 },
  bowlerCard: {
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 18,
    gap: 12,
  },
  bowlerTitle: { color: colors.ink, fontSize: 28, fontWeight: "600" },
  bowlerHint: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  bowlerList: { gap: 8 },
  bowlerRow: { marginBottom: 0 },
  endInnings: { alignItems: "center", paddingVertical: 6 },
  endInningsText: { color: colors.wicket, fontWeight: "700" },
  scorecard: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: colors.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  scorecardText: { color: colors.white, fontSize: 12, fontWeight: "700", letterSpacing: 0.6, textTransform: "uppercase" },
  card: { backgroundColor: colors.card, borderRadius: 28, borderWidth: 1, borderColor: colors.line, padding: 16 },
  between: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  kicker: { color: colors.muted, fontSize: 11, letterSpacing: 1, textTransform: "uppercase" },
  score: { color: colors.ink, fontSize: 56, fontWeight: "600" },
  overs: { color: colors.ink, fontSize: 28, fontWeight: "600" },
  need: { marginTop: 12, backgroundColor: colors.chip, borderRadius: 16, padding: 12 },
  needTitle: { color: colors.ink, fontSize: 22, fontWeight: "600" },
  needMeta: { color: colors.ink, marginTop: 4 },
  meta: { color: colors.muted, marginTop: 8, fontSize: 13 },
  block: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 6 },
  name: { color: colors.ink, fontWeight: "600", fontSize: 16, flexShrink: 1 },
  figures: { color: colors.ink },
  balls: { marginTop: 8, gap: 6 },
  ballRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { minWidth: 32, height: 32, borderRadius: 16, overflow: "hidden", textAlign: "center", textAlignVertical: "center", lineHeight: 32, paddingHorizontal: 8, fontWeight: "600" },
  pad: { gap: 8 },
  free: { backgroundColor: colors.chip, color: colors.extra, textAlign: "center", borderRadius: 12, paddingVertical: 8, fontWeight: "600" },
  freeText: { color: colors.extra, fontWeight: "600" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  grid4: { flexDirection: "row", gap: 8 },
  grid2: { flexDirection: "row", gap: 8 },
  grid3: { flexDirection: "row", gap: 8 },
  key: { flexGrow: 1, flexBasis: "30%", height: 64, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  keyInk: { backgroundColor: colors.ink, borderColor: colors.ink },
  keyText: { color: colors.ink, fontSize: 24, fontWeight: "600" },
  keyTextOn: { color: colors.white, fontSize: 22, fontWeight: "600" },
  extra: { flex: 1, height: 46, borderRadius: 14, backgroundColor: colors.chip, alignItems: "center", justifyContent: "center" },
  extraText: { color: colors.extra, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 },
  wicket: { flex: 1, height: 52, borderRadius: 16, backgroundColor: colors.wicket, alignItems: "center", justifyContent: "center" },
  undo: { flex: 1, height: 52, borderRadius: 16, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  small: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, alignItems: "center", justifyContent: "center" },
  smallText: { color: colors.ink, fontWeight: "600" },
  rowWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  run: { minWidth: 56, height: 52, paddingHorizontal: 12, borderRadius: 14, backgroundColor: colors.ink, alignItems: "center", justifyContent: "center" },
  tag: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 },
  tagOut: { backgroundColor: colors.wicket, borderColor: colors.wicket },
  tagText: { color: colors.ink, fontWeight: "600" },
  tagTextOn: { color: colors.white },
  stack: { gap: 8 },
  panel: { gap: 8, maxHeight: 280 },
  panelScroll: { maxHeight: 160 },
  panelRow: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, borderRadius: 12, padding: 10, marginBottom: 8 },
  off: { opacity: 0.4 },
  popupWrap: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(12, 46, 34, 0.45)", padding: 24 },
  popup: { width: "100%", maxWidth: 360, backgroundColor: colors.card, borderRadius: 24, padding: 20 },
  popupTitle: { color: colors.ink, fontSize: 28, fontWeight: "600" },
  popupBody: { color: colors.muted, fontSize: 16, lineHeight: 22, marginTop: 8, marginBottom: 18 },
});
