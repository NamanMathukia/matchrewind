import {
  describeBall,
  needed,
  over,
  remaining,
  requiredRate,
  result,
  scoreAt,
  scoreText,
  type Ball,
  type MatchInfo,
} from "./cricket";

const clamp = (n: number) => Math.round(Math.max(0, Math.min(100, n)));
export type TurningPoint = ReturnType<typeof impact>;
export type MomentumPoint = { index: number; over: string; pressure: number };
export type Perspective = "batting" | "bowling" | "neutral";
export type Detail = "quick" | "standard" | "detailed";
export type CatchupRequest = {
  matchId: string;
  start: number;
  end: number;
  perspective: Perspective;
  detail: Detail;
};

export function pressure(score: Ball["after"]) {
  const outcome = result(score);
  if (outcome === "chased") return 0;
  if (outcome === "defended") return 100;
  if (outcome === "tied") return 50;
  const required = requiredRate(score);
  if (required === null) return 50;
  return clamp(36 + (required - 8) * 6 + score.wickets * 3 + score.balls / 12);
}

export function impact(ball: Ball, previous: Ball[], partnershipRuns: number) {
  const { delivery, before, after } = ball;
  const recent = [...previous.slice(-5), ball];
  const isBoundary = (item: Ball["delivery"]) =>
    !item.nonBoundary && (item.runs === 4 || item.runs === 6);
  const boundary = isBoundary(delivery);
  const cluster =
    boundary &&
    recent.filter(({ delivery: item }) => isBoundary(item)).length >= 2;
  const dots =
    after.balls > before.balls &&
    after.runs === before.runs &&
    recent.slice(-3).length === 3 &&
    recent.slice(-3).every((item) => item.after.runs === item.before.runs);
  const milestone =
    !delivery.wicket &&
    partnershipRuns >= 40 &&
    partnershipRuns - (after.runs - before.runs) < 40;
  const delta = Math.abs(pressure(after) - pressure(before));
  const late = before.balls >= 90 ? 12 : 0;
  const breakUp = delivery.wicket && partnershipRuns >= 30;
  const score = clamp(
    (delivery.wicket ? 43 + before.wickets * 2 + (breakUp ? 10 : 0) : 0) +
      (cluster ? 26 : boundary ? 9 : 0) +
      (dots ? 24 : 0) +
      (milestone ? 30 : 0) +
      Math.min(28, delta * 2) +
      late +
      (result(after) ? 50 : 0),
  );
  const type: "Wicket" | "Boundary" | "Partnership" | "Pressure" | "Result" =
    result(after)
      ? "Result"
      : delivery.wicket
        ? "Wicket"
        : milestone
          ? "Partnership"
          : boundary
            ? "Boundary"
            : "Pressure";
  const player = delivery.wicket
    ? (delivery.dismissed ?? delivery.batter)
    : dots
      ? delivery.bowler
      : delivery.batter;
  const explanation = result(after)
    ? "This delivery settled the chase."
    : breakUp
      ? "The pair added " +
        partnershipRuns +
        " runs in this passage before the wicket."
      : delivery.wicket
        ? "The wicket left " +
          (10 - after.wickets) +
          " in hand" +
          (late ? " in the closing overs." : ".")
        : milestone
          ? "The pair reached 40 runs in this passage, giving the chase a stable scoring pair."
          : cluster
            ? "A boundary cluster eased the immediate scoring pressure."
            : dots
              ? "Three consecutive scoreless deliveries used up time in the chase."
              : delta > 0
                ? "The chase pressure index moved by " + delta + " points."
                : "The delivery kept the chase moving.";
  return {
    id: ball.id,
    index: ball.index,
    over: ball.over,
    type,
    player,
    score,
    explanation,
    before: scoreText(before),
    after: scoreText(after),
    pressureBefore: pressure(before),
    pressureAfter: pressure(after),
  };
}

export function turningPoints(events: Ball[], start: number) {
  let standStart = events[start - 1]?.after.runs ?? 0;
  const interval = events.slice(start);
  return interval
    .map((ball, i) => {
      const stand =
        (ball.delivery.wicket ? ball.before.runs : ball.after.runs) -
        standStart;
      const point = impact(ball, interval.slice(Math.max(0, i - 5), i), stand);
      if (ball.delivery.wicket) standStart = ball.after.runs;
      return point;
    })
    .filter((point) => point.score >= 29)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, 3)
    .sort((a, b) => a.index - b.index);
}

export function momentum(events: Ball[], target: number): MomentumPoint[] {
  return [
    { index: 0, over: "0.0", pressure: pressure(scoreAt([], 0, target)) },
    ...events.map((ball) => ({
      index: ball.index,
      over: ball.over,
      pressure: pressure(ball.after),
    })),
  ];
}

export function watchNext(
  score: Ball["after"],
  info: MatchInfo,
  perspective: Perspective = "neutral",
): string[] {
  const outcome = result(score);
  if (outcome === "chased")
    return [
      info.batting.name +
        " reached the target with " +
        (10 - score.wickets) +
        " wickets in hand.",
    ];
  if (outcome === "tied")
    return [
      "The chase ended level. This replay ends at the close of regulation.",
    ];
  if (outcome === "defended")
    return [
      info.bowling.name +
        " defended the total by " +
        (needed(score) - 1) +
        " runs.",
    ];
  const rate = requiredRate(score) ?? 0;
  return [
    rate >= 9
      ? perspective === "bowling"
        ? "Watch whether " +
          info.bowling.name +
          " can deny boundaries and keep the required rate high."
        : "Watch whether " +
          info.batting.name +
          " can find a boundary without losing another wicket."
      : "Watch whether the chasing pair can keep rotating the strike and hold the required rate steady.",
    score.wickets >= 6
      ? "Few wickets remain. Losing the current pair would expose the tail."
      : remaining(score) <= 24
        ? "With the final overs underway, compare each over's runs with the required rate."
        : "Watch how the bowling side responds if the current pair starts scoring freely.",
  ];
}

function contributions(events: Ball[]) {
  const totals = new Map<
    string,
    { id: string; name: string; runs: number; wickets: number }
  >();
  for (const { delivery: d } of events) {
    for (const player of [d.batter, d.bowler]) {
      if (!totals.has(player.id))
        totals.set(player.id, { ...player, runs: 0, wickets: 0 });
    }
    totals.get(d.batter.id)!.runs += d.runs;
    if (d.wicket && d.wicket !== "run out") totals.get(d.bowler.id)!.wickets++;
  }
  return [...totals.values()]
    .filter((player) => player.runs || player.wickets)
    .sort((a, b) => b.runs + b.wickets * 18 - (a.runs + a.wickets * 18))
    .slice(0, 3);
}

export function matchContext(
  info: MatchInfo,
  observed: Ball[],
  request: CatchupRequest,
) {
  const events = observed.slice(0, request.end);
  const missed = events.slice(request.start);
  const before = scoreAt(events, request.start, info.target);
  const after = scoreAt(events, request.end, info.target);
  let stand = 0;
  let bestStand = 0;
  let scoreless = 0;
  let wicketsInSix = 0;
  for (const [i, ball] of missed.entries()) {
    stand += ball.after.runs - ball.before.runs;
    bestStand = Math.max(bestStand, stand);
    if (ball.delivery.wicket) stand = 0;
    if (
      ball.after.runs === ball.before.runs &&
      ball.after.balls > ball.before.balls
    )
      scoreless++;
    wicketsInSix = Math.max(
      wicketsInSix,
      missed
        .slice(Math.max(0, i - 5), i + 1)
        .filter((event) => event.delivery.wicket).length,
    );
  }
  return {
    start: request.start,
    end: request.end,
    startOver: over(before.balls),
    endOver: over(after.balls),
    batting: info.batting.name,
    bowling: info.bowling.name,
    perspective: request.perspective,
    detail: request.detail,
    runs: after.runs - before.runs,
    wickets: after.wickets - before.wickets,
    balls: after.balls - before.balls,
    deliveries: missed.length,
    extras: after.extras - before.extras,
    before: scoreText(before),
    after: scoreText(after),
    requiredBefore: requiredRate(before),
    requiredAfter: requiredRate(after),
    pressureBefore: pressure(before),
    pressureAfter: pressure(after),
    bestStand,
    scoreless,
    wicketsInSix,
    remaining: remaining(after),
    needed: needed(after),
    outcome: result(after),
    points: turningPoints(events, request.start),
    players: contributions(missed),
    watch: watchNext(after, info, request.perspective),
    recent: missed.slice(-6).map(describeBall),
  };
}
export type MatchContext = ReturnType<typeof matchContext>;
