export type Team = { name: string; short: string; color: string };
export type Player = { id: string; name: string };
export type Delivery = {
  batter: Player;
  bowler: Player;
  runs: number;
  extras?: { kind: "wide" | "no-ball" | "bye" | "leg-bye"; runs: number }[];
  nonBoundary?: boolean;
  wicket?:
    | "bowled"
    | "caught"
    | "caught and bowled"
    | "lbw"
    | "run out"
    | "stumped"
    | "hit wicket";
  dismissed?: Player;
};
export type Innings = { team: Team; deliveries: Delivery[] };
export type MatchInfo = {
  id: string;
  batting: Team;
  bowling: Team;
  venue: string;
  title: string;
  description: string;
  date: string;
  firstScore: string;
  target: number;
  initial: number;
};
export type Score = {
  runs: number;
  wickets: number;
  balls: number;
  extras: number;
  target: number | null;
};
export type Ball = {
  id: string;
  index: number;
  over: string;
  delivery: Delivery;
  before: Score;
  after: Score;
};
export type Match = {
  info: MatchInfo;
  first: Innings;
  chase: Ball[];
  boundaries: { index: number; over: number }[];
};
export interface MatchProvider {
  list(): MatchInfo[];
  get(id: string): Match | undefined;
}

export const over = (balls: number) =>
  Math.floor(balls / 6) + "." + (balls % 6);
export const scoreText = (score: Score) => score.runs + "/" + score.wickets;
export const rate = (runs: number, balls: number) =>
  balls > 0 ? (runs * 6) / balls : null;
export const remaining = (score: Score) => Math.max(0, 120 - score.balls);
export const needed = (score: Score) =>
  Math.max(0, (score.target ?? score.runs) - score.runs);
export const result = (score: Score) => {
  if (score.target !== null && score.runs >= score.target) return "chased";
  if (score.balls >= 120 || score.wickets === 10) {
    if (score.target === null) return "innings complete";
    return score.runs === score.target - 1 ? "tied" : "defended";
  }
  return null;
};
export const requiredRate = (score: Score) =>
  result(score) || score.target === null
    ? null
    : rate(needed(score), remaining(score));

export function scoreInnings(
  deliveries: Delivery[],
  target: number | null,
): Ball[] {
  let score: Score = { runs: 0, wickets: 0, balls: 0, extras: 0, target };
  const events: Ball[] = [];
  for (const delivery of deliveries) {
    if (result(score)) break;
    const extras = delivery.extras ?? [];
    const extraRuns = extras.reduce((sum, extra) => sum + extra.runs, 0);
    const illegal = extras.find(
      (extra) => extra.kind === "wide" || extra.kind === "no-ball",
    );
    const legal = !illegal;
    const before = score;
    score = {
      ...score,
      balls: score.balls + Number(legal),
      runs: score.runs + delivery.runs + extraRuns,
      wickets: score.wickets + Number(Boolean(delivery.wicket)),
      extras: score.extras + extraRuns,
    };
    const index = events.length + 1;
    const label = Math.floor(before.balls / 6) + "." + ((before.balls % 6) + 1);
    events.push({
      id: "ball-" + index,
      index,
      over: legal ? label : label + " " + illegal?.kind,
      delivery,
      before,
      after: score,
    });
  }
  return events;
}

export function scoreAt(
  events: Ball[],
  position: number,
  target: number,
): Score {
  return (
    events[position - 1]?.after ?? {
      runs: 0,
      wickets: 0,
      balls: 0,
      extras: 0,
      target,
    }
  );
}

export function intervalStart(events: Ball[], overs: number) {
  const cutoff = (events.at(-1)?.after.balls ?? 0) - overs * 6;
  if (cutoff <= 0) return 0;
  return events.find((ball) => ball.after.balls === cutoff)?.index ?? 0;
}

export function describeBall(ball: Ball) {
  const { batter, bowler, runs, extras, wicket, dismissed, nonBoundary } =
    ball.delivery;
  const matchup = bowler.name + " to " + batter.name;
  if (wicket)
    return (
      matchup +
      " · " +
      (dismissed ?? batter).name +
      " dismissed (" +
      wicket +
      ")"
    );
  if (extras?.length)
    return (
      matchup +
      " · " +
      extras.map((extra) => extra.runs + " " + extra.kind).join(" + ") +
      (runs ? " + " + runs + " off the bat" : "")
    );
  if (nonBoundary) return matchup + " · " + runs + " runs";
  return (
    matchup +
    " · " +
    ({
      0: "dot ball",
      1: "single",
      2: "two runs",
      3: "three runs",
      4: "four",
      6: "six",
    }[runs] ?? runs + " runs")
  );
}
