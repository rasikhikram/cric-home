import type {
  BatterStatus,
  Dismissal,
  Fow,
  Player,
  Result,
  Setup,
  TeamId,
} from "./types";

export function otherTeam(team: TeamId): TeamId {
  return team === "a" ? "b" : "a";
}

export function battingFirst(setup: Setup): TeamId {
  return setup.decision === "bat" ? setup.tossWonBy : otherTeam(setup.tossWonBy);
}

export function titleCase(value: string) {
  return value.replace(/[A-Za-z]+(?:'[A-Za-z]+)?/g, (word) => {
    if (word.length <= 3 && word === word.toUpperCase()) return word;
    return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
  });
}

export function teamName(setup: Setup, team: TeamId) {
  return titleCase(team === "a" ? setup.teamA : setup.teamB);
}

export function displayName(players: Player[], id: string) {
  const player = players.find((item) => item.id === id);
  if (!player) return "Player";
  const name = titleCase(player.name);
  const same = players.filter(
    (item) =>
      item.team === player.team &&
      item.name.trim().toLowerCase() === player.name.trim().toLowerCase(),
  );
  if (same.length < 2) return name;
  const tail = player.phone.replace(/\D/g, "").slice(-4);
  return tail ? `${name} · ${tail}` : name;
}

/**
 * Cricket run rate, required rate, and economy are runs per 6 balls.
 * A 5-ball or 7-ball over still uses 6 here, which is how CricHeroes quotes them.
 */
export function perSix(runs: number, balls: number): number | null {
  if (balls <= 0) return null;
  return (runs * 6) / balls;
}

export function formatRate(value: number | null) {
  if (value == null || !Number.isFinite(value)) return "–";
  return value.toFixed(2);
}

export function formatStrike(runs: number, balls: number) {
  if (balls <= 0) return "–";
  return ((runs * 100) / balls).toFixed(1);
}

export function oversText(legalBalls: number, ballsPerOver: number) {
  const per = Math.max(1, ballsPerOver);
  const overs = Math.floor(legalBalls / per);
  const balls = legalBalls % per;
  return `${overs}.${balls}`;
}

export function economy(runs: number, balls: number) {
  return perSix(runs, balls);
}

export function needLine(needed: number, ballsLeft: number) {
  const runs = needed === 1 ? "run" : "runs";
  const balls = ballsLeft === 1 ? "ball" : "balls";
  return `Need ${needed} ${runs} off ${ballsLeft} ${balls}`;
}

export function howOut(
  status: BatterStatus,
  dismissal: Dismissal | null,
  players: Player[],
) {
  if (status === "batting") return "not out";
  if (status === "hurt") return "retired hurt";
  if (status === "yet") return "";
  if (!dismissal) return "";
  if (dismissal.kind === "retired") return "retired out";
  const bowler = dismissal.bowlerId
    ? displayName(players, dismissal.bowlerId)
    : "";
  const fielder = dismissal.fielderId
    ? displayName(players, dismissal.fielderId)
    : "";
  switch (dismissal.kind) {
    case "bowled":
      return `b ${bowler}`;
    case "caught":
      if (dismissal.fielderId && dismissal.fielderId === dismissal.bowlerId) {
        return `c & b ${bowler}`;
      }
      return `c ${fielder} b ${bowler}`;
    case "lbw":
      return `lbw b ${bowler}`;
    case "stumped":
      return `st ${fielder} b ${bowler}`;
    case "hitwicket":
      return `hit wicket b ${bowler}`;
    case "runout":
      return fielder ? `run out (${fielder})` : "run out";
  }
}

export function fowText(fow: Fow, players: Player[], ballsPerOver: number) {
  return `${fow.wickets}-${fow.runs} (${displayName(players, fow.batterId)}, ${oversText(fow.legalBalls, ballsPerOver)} ov)`;
}

export function tossLine(setup: Setup) {
  const winner = teamName(setup, setup.tossWonBy);
  const choice = setup.decision === "bat" ? "bat" : "bowl";
  const length =
    setup.ballsPerOver === 6
      ? `${setup.overs} overs`
      : `${setup.overs} overs of ${setup.ballsPerOver}`;
  return `${length} · ${winner} won the toss and chose to ${choice}`;
}

export function resultSentence(setup: Setup, result: Result) {
  if (result.by === "tie" || result.winner === "tie") return "Match tied";
  const name = teamName(setup, result.winner);
  if (result.by === "wickets") {
    const wicket = result.margin === 1 ? "wicket" : "wickets";
    const left =
      result.ballsLeft > 0
        ? ` with ${result.ballsLeft} ${result.ballsLeft === 1 ? "ball" : "balls"} remaining`
        : "";
    return `${name} won by ${result.margin} ${wicket}${left}`;
  }
  const run = result.margin === 1 ? "run" : "runs";
  return `${name} won by ${result.margin} ${run}`;
}

export function figures(
  balls: number,
  maidens: number,
  runs: number,
  wickets: number,
  ballsPerOver: number,
) {
  return `${oversText(balls, ballsPerOver)}-${maidens}-${runs}-${wickets}`;
}
