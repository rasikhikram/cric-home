import type { InningsView, MatchDoc, MatchView } from "@/lib/cricket/types";
import {
  displayName,
  economy,
  formatRate,
  formatStrike,
  fowText,
  howOut,
  oversText,
  resultSentence,
  teamName,
  tossLine,
} from "@/lib/cricket/format";

export function ScorecardView({ doc, view }: { doc: MatchDoc; view: MatchView }) {
  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-sm text-muted">{tossLine(doc.setup)}</p>
        {view.result ? (
          <p className="display mt-2 text-3xl leading-tight">{resultSentence(doc.setup, view.result)}</p>
        ) : null}
      </div>
      {view.innings1 ? <InningsCard doc={doc} innings={view.innings1} /> : null}
      {view.innings2 ? <InningsCard doc={doc} innings={view.innings2} /> : null}
    </div>
  );
}

function InningsCard({ doc, innings }: { doc: MatchDoc; innings: InningsView }) {
  const per = doc.setup.ballsPerOver;
  const extras = innings.extras;
  const extraBits = [
    extras.bye ? `b ${extras.bye}` : "",
    extras.legBye ? `lb ${extras.legBye}` : "",
    extras.wide ? `w ${extras.wide}` : "",
    extras.noBall ? `nb ${extras.noBall}` : "",
  ].filter(Boolean);

  return (
    <section className="rounded-[28px] border border-line bg-white p-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            {teamName(doc.setup, innings.battingTeam)} · {innings.index === 1 ? "1st" : "2nd"}
          </p>
          <p className="display mt-1 text-4xl leading-none">
            {innings.runs}/{innings.wickets}
          </p>
        </div>
        <p className="text-sm text-muted tabular-nums">
          {oversText(innings.legalBalls, per)} ov
          {innings.reason === "declared" ? " · declared" : innings.reason === "given" ? " · entered" : ""}
        </p>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[28rem] text-left text-sm">
          <thead className="text-xs tracking-wide text-muted uppercase">
            <tr>
              <th className="py-2 font-medium">Batter</th>
              <th className="px-2 py-2 text-right font-medium">R</th>
              <th className="px-2 py-2 text-right font-medium">B</th>
              <th className="px-2 py-2 text-right font-medium">4s</th>
              <th className="px-2 py-2 text-right font-medium">6s</th>
              <th className="py-2 text-right font-medium">SR</th>
            </tr>
          </thead>
          <tbody>
            {innings.batters.map((batter) => (
              <tr key={batter.id} className="border-t border-line align-top">
                <td className="py-2 pr-3">
                  <p className="font-medium">
                    {displayName(doc.players, batter.id)}
                    {batter.onStrike ? " *" : ""}
                  </p>
                  <p className="text-xs text-muted">
                    {doc.players.find((player) => player.id === batter.id)?.phone}
                  </p>
                  <p className="text-xs text-muted">
                    {howOut(batter.status, batter.dismissal, doc.players)}
                  </p>
                </td>
                <td className="px-2 py-2 text-right font-medium tabular-nums">{batter.runs}</td>
                <td className="px-2 py-2 text-right tabular-nums">{batter.balls}</td>
                <td className="px-2 py-2 text-right tabular-nums">{batter.fours}</td>
                <td className="px-2 py-2 text-right tabular-nums">{batter.sixes}</td>
                <td className="py-2 text-right tabular-nums">{formatStrike(batter.runs, batter.balls)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-sm text-muted">
        Extras {extras.total}
        {extraBits.length ? ` (${extraBits.join(", ")})` : ""}
      </p>
      {innings.didNotBat.length ? (
        <p className="mt-2 text-sm text-muted">
          Did not bat: {innings.didNotBat.map((id) => displayName(doc.players, id)).join(", ")}
        </p>
      ) : null}
      {innings.fow.length ? (
        <p className="mt-2 text-sm text-muted">
          Fall of wickets: {innings.fow.map((fow) => fowText(fow, doc.players, per)).join(", ")}
        </p>
      ) : null}

      {innings.bowlers.length ? (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[24rem] text-left text-sm">
            <thead className="text-xs tracking-wide text-muted uppercase">
              <tr>
                <th className="py-2 font-medium">Bowler</th>
                <th className="px-2 py-2 text-right font-medium">O</th>
                <th className="px-2 py-2 text-right font-medium">M</th>
                <th className="px-2 py-2 text-right font-medium">R</th>
                <th className="px-2 py-2 text-right font-medium">W</th>
                <th className="py-2 text-right font-medium">Econ</th>
              </tr>
            </thead>
            <tbody>
              {innings.bowlers.map((bowler) => (
                <tr key={bowler.id} className="border-t border-line">
                  <td className="py-2">{displayName(doc.players, bowler.id)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{oversText(bowler.balls, per)}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{bowler.maidens}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{bowler.runs}</td>
                  <td className="px-2 py-2 text-right tabular-nums">{bowler.wickets}</td>
                  <td className="py-2 text-right tabular-nums">{formatRate(economy(bowler.runs, bowler.balls))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
