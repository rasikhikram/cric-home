export type TeamId = "a" | "b";

export type ExtraKind = "wide" | "noball" | "bye" | "legbye";

export type WicketKind =
  | "bowled"
  | "caught"
  | "lbw"
  | "stumped"
  | "hitwicket"
  | "runout";

export type BatterStatus = "yet" | "batting" | "out" | "hurt";

export type CompleteReason = "overs" | "allout" | "target" | "declared" | "given";

export type TokenKind =
  | "dot"
  | "run"
  | "four"
  | "six"
  | "wide"
  | "noball"
  | "bye"
  | "legbye"
  | "wicket";

export type Token = {
  label: string;
  kind: TokenKind;
  runs: number;
};

export type Fow = {
  wickets: number;
  runs: number;
  batterId: string;
  legalBalls: number;
};

export type Dismissal = {
  kind: WicketKind | "retired";
  bowlerId?: string;
  fielderId?: string;
};

export type Player = {
  id: string;
  team: TeamId;
  name: string;
  phone: string;
};

export type Setup = {
  teamA: string;
  teamB: string;
  overs: number;
  ballsPerOver: number;
  tossWonBy: TeamId;
  decision: "bat" | "bowl";
  /** Kept on saved matches. The innings uses one-fifth of the overs instead. */
  maxBowlerOvers: number | null;
  /** Match title, or the tournament this game belongs to. */
  title?: string;
  ground?: string;
  kind?: "match" | "tournament";
  /** Wickets that end an innings. Omitted means 10. */
  wickets?: number;
  /** Typed first-innings total, so scoring starts at the chase. */
  givenFirst?: { runs: number; wickets: number; legalBalls: number } | null;
};

export type WicketInput = {
  kind: WicketKind;
  outId: string;
  fielderId?: string;
};

export type MatchEvent =
  | {
      type: "start";
      innings: 1 | 2;
      strikerId: string;
      nonStrikerId: string;
      bowlerId: string;
    }
  | {
      type: "ball";
      innings: 1 | 2;
      /** Bat runs, bye runs, or runs taken in addition to a wide. */
      runs: number;
      extra?: ExtraKind;
      /** Set when a no-ball is also a bye or leg-bye. */
      byeOrLeg?: "bye" | "legbye";
      wicket?: WicketInput;
      incomingId?: string;
    }
  | { type: "swap"; innings: 1 | 2 }
  | { type: "bowler"; innings: 1 | 2; bowlerId: string }
  | { type: "batter"; innings: 1 | 2; playerId: string }
  | {
      type: "retire";
      innings: 1 | 2;
      playerId: string;
      hurt: boolean;
      incomingId?: string;
    }
  | { type: "declare"; innings: 1 | 2 };

export type MatchStep = "setup" | "squads" | "lineup";

export type MatchDoc = {
  id: string;
  createdAt: number;
  setup: Setup;
  players: Player[];
  events: MatchEvent[];
  step: MatchStep;
};

export type BatterEnd = "striker" | "non";

export type BatterView = {
  id: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  status: BatterStatus;
  dismissal: Dismissal | null;
  onStrike: boolean;
};

export type BowlerView = {
  id: string;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
};

export type InningsView = {
  index: 1 | 2;
  battingTeam: TeamId;
  bowlingTeam: TeamId;
  runs: number;
  wickets: number;
  legalBalls: number;
  extras: {
    wide: number;
    noBall: number;
    bye: number;
    legBye: number;
    total: number;
  };
  batters: BatterView[];
  bowlers: BowlerView[];
  didNotBat: string[];
  strikerId: string | null;
  nonStrikerId: string | null;
  bowlerId: string | null;
  partnership: { runs: number; balls: number };
  fow: Fow[];
  thisOver: Token[];
  previousOvers: Token[][];
  freeHit: boolean;
  needsBowler: boolean;
  needsBatter: { end: BatterEnd; stayingId: string } | null;
  waitingIds: string[];
  complete: boolean;
  reason: CompleteReason | null;
  /** Null until a legal ball or a scoring extra has been bowled. */
  crr: number | null;
  rrr: number | null;
  needed: number | null;
  ballsLeft: number;
  wicketsLeft: number;
  projected: number | null;
  target: number | null;
  maxWickets: number;
  lastBowlerId: string | null;
  /** Bowler who just finished an over and cannot bowl again in this innings. */
  limitBowlerId: string | null;
};

export type Result = {
  winner: TeamId | "tie";
  by: "wickets" | "runs" | "tie";
  margin: number;
  ballsLeft: number;
};

export type MatchPhase = "openers-1" | "live" | "break" | "result";

export type MatchView = {
  innings1: InningsView | null;
  innings2: InningsView | null;
  current: 1 | 2 | null;
  phase: MatchPhase;
  result: Result | null;
  battingFirst: TeamId;
};
