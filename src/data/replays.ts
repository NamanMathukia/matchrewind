import "server-only";
import { z } from "zod";
import {
  scoreInnings,
  scoreText,
  type Delivery,
  type Match,
  type MatchProvider,
  type Team,
} from "@/lib/cricket";
import close from "./matches/1359487.json";
import collapse from "./matches/1473468.json";

const teams: Record<string, Omit<Team, "name">> = {
  "Kolkata Knight Riders": { short: "KKR", color: "#b39cff" },
  "Gujarat Titans": { short: "GT", color: "#6da9ff" },
  "Punjab Kings": { short: "PBKS", color: "#ff746d" },
};
const extraKinds = {
  wides: "wide",
  noballs: "no-ball",
  byes: "bye",
  legbyes: "leg-bye",
} as const;
const rawDelivery = z.object({
  batter: z.string(),
  bowler: z.string(),
  runs: z.object({
    batter: z.number().int().nonnegative(),
    extras: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
    non_boundary: z.boolean().optional(),
  }),
  extras: z
    .partialRecord(
      z.enum(["wides", "noballs", "byes", "legbyes"]),
      z.number().int().positive(),
    )
    .optional(),
  wickets: z
    .array(
      z.object({
        kind: z.enum([
          "bowled",
          "caught",
          "caught and bowled",
          "lbw",
          "run out",
          "stumped",
          "hit wicket",
        ]),
        player_out: z.string(),
      }),
    )
    .max(1)
    .optional(),
});
const sourceSchema = z.object({
  info: z.object({
    venue: z.string(),
    dates: z.tuple([z.string()]),
    overs: z.literal(20),
    balls_per_over: z.literal(6),
    registry: z.object({ people: z.record(z.string(), z.string()) }),
  }),
  innings: z.tuple([
    z.object({
      team: z.string(),
      overs: z.array(z.object({ deliveries: z.array(rawDelivery) })),
    }),
    z.object({
      team: z.string(),
      overs: z.array(z.object({ deliveries: z.array(rawDelivery) })),
    }),
  ]),
});

function fixture(
  raw: unknown,
  id: string,
  title: string,
  description: string,
  entryOver: number,
): Match {
  const data = sourceSchema.parse(raw);
  const player = (name: string) => ({
    id: data.info.registry.people[name],
    name,
  });
  const innings = data.innings.map((item) => {
    const team = { name: item.team, ...teams[item.team] };
    const deliveries = item.overs.flatMap((overs) =>
      overs.deliveries.map((delivery): Delivery => {
        const wicket = delivery.wickets?.[0];
        const extras = Object.entries(delivery.extras ?? {}).map(
          ([key, runs]) => ({
            kind: extraKinds[key as keyof typeof extraKinds],
            runs,
          }),
        );
        if (
          extras.reduce((sum, extra) => sum + extra.runs, 0) !==
            delivery.runs.extras ||
          delivery.runs.extras + delivery.runs.batter !== delivery.runs.total
        )
          throw new Error("Unsupported Cricsheet extras");
        return {
          batter: player(delivery.batter),
          bowler: player(delivery.bowler),
          runs: delivery.runs.batter,
          extras,
          nonBoundary: delivery.runs.non_boundary,
          wicket: wicket?.kind,
          dismissed: wicket && player(wicket.player_out),
        };
      }),
    );
    return { team, deliveries };
  });
  const [first, second] = innings;
  const firstScore = scoreInnings(first.deliveries, null).at(-1)!.after;
  const target = firstScore.runs + 1;
  const chase = scoreInnings(second.deliveries, target);
  const boundaries = [
    { index: 0, over: 0 },
    ...chase
      .filter(
        (ball) =>
          ball.after.balls > ball.before.balls && ball.after.balls % 6 === 0,
      )
      .map((ball) => ({ index: ball.index, over: ball.after.balls / 6 })),
  ];
  return {
    info: {
      id,
      batting: second.team,
      bowling: first.team,
      title,
      description,
      date: data.info.dates[0],
      venue: data.info.venue,
      firstScore: scoreText(firstScore),
      target,
      initial: boundaries[entryOver].index,
    },
    first,
    chase,
    boundaries,
  };
}

const matches = [
  fixture(
    close,
    "final-over-chase",
    "The final-over chase",
    "A steep chase comes down to the closing deliveries.",
    15,
  ),
  fixture(
    collapse,
    "middle-overs-collapse",
    "The middle-overs collapse",
    "A chase in control unravels as wickets start falling.",
    13,
  ),
];

export const replayProvider: MatchProvider = {
  list: () => matches.map(({ info }) => info),
  get: (id) => matches.find(({ info }) => info.id === id),
};
