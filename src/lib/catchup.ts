import { z } from "zod";
import type { MatchContext } from "./analytics";

export const requestSchema = z
  .object({
    matchId: z
      .string()
      .min(1)
      .max(40)
      .regex(/^[a-z0-9-]+$/),
    start: z.number().int().min(0).max(300),
    end: z.number().int().min(0).max(300),
    perspective: z.enum(["batting", "bowling", "neutral"]),
    detail: z.enum(["quick", "standard", "detailed"]),
  })
  .strict();

const line = z.string().trim().min(3).max(240);
export const narrativeSchema = z
  .object({
    headline: line,
    summary: z.string().trim().min(10).max(1100),
    turningPoints: z
      .array(
        z.object({ eventId: z.string().max(16), explanation: line }).strict(),
      )
      .max(3),
    playerSpotlight: z
      .object({ playerId: z.string().max(16), explanation: line })
      .strict()
      .nullable(),
    watchNext: z.array(line).min(1).max(3),
  })
  .strict();
export type Narrative = z.infer<typeof narrativeSchema>;
export const responseSchema = z.object({
  source: z.enum(["gemini", "analytical"]),
  narrative: narrativeSchema,
});
export type CatchupResponse = {
  source: "gemini" | "analytical";
  context: MatchContext;
  narrative: Narrative;
};

export function validateNarrative(
  value: unknown,
  context: MatchContext,
): Narrative {
  const parsed = narrativeSchema.parse(value);
  const ids = parsed.turningPoints.map((point) => point.eventId);
  if (
    new Set(ids).size !== ids.length ||
    ids.some((id) => !context.points.some((point) => point.id === id))
  ) {
    throw new Error("Invalid event reference");
  }
  if (
    parsed.playerSpotlight &&
    !context.players.some(
      (player) => player.id === parsed.playerSpotlight?.playerId,
    )
  ) {
    throw new Error("Invalid player reference");
  }
  return parsed;
}

export function fallback(c: MatchContext): CatchupResponse {
  const change = c.pressureAfter - c.pressureBefore;
  const headline = c.outcome
    ? c.watch[0]
    : c.batting + " need " + c.needed + " from " + c.remaining + " balls.";
  const tone =
    c.perspective === "batting"
      ? change > 0
        ? "Your side has more work to do."
        : change < 0
          ? "Your side eased the pressure."
          : "Your side held its position."
      : c.perspective === "bowling"
        ? change > 0
          ? "Your bowlers tightened the chase."
          : change < 0
            ? "Your bowlers lost some control of the chase."
            : "Your bowlers held the chase in balance."
        : change > 0
          ? "The chase got harder."
          : change < 0
            ? "The chase opened up."
            : "The pressure index held steady.";
  const summary = [
    c.deliveries
      ? c.batting +
        " added " +
        c.runs +
        (c.runs === 1 ? " run" : " runs") +
        " and lost " +
        c.wickets +
        (c.wickets === 1 ? " wicket" : " wickets") +
        " in the missed passage."
      : "There are no new deliveries in this interval.",
  ];
  if (c.deliveries && !c.outcome) summary.push(tone);
  if (c.deliveries && c.detail !== "quick") {
    summary.push(
      c.wicketsInSix >= 2
        ? c.wicketsInSix +
            " wickets fell within six deliveries, interrupting partnerships."
        : "The strongest stand added " +
            c.bestStand +
            " runs within the interval.",
    );
    if (c.requiredAfter !== null && c.requiredBefore !== null)
      summary.push(
        "The required rate moved from " +
          c.requiredBefore.toFixed(2) +
          " to " +
          c.requiredAfter.toFixed(2) +
          " runs per over.",
      );
  }
  if (c.deliveries && c.detail === "detailed") {
    summary.push(
      c.scoreless +
        " legal deliveries went scoreless. The chase moved from " +
        c.before +
        " to " +
        c.after +
        ".",
    );
    if (c.points.length)
      summary.push(
        c.points
          .map(
            (point) =>
              "At " +
              point.over +
              ", " +
              point.explanation.charAt(0).toLowerCase() +
              point.explanation.slice(1),
          )
          .join(" "),
      );
  }
  const player = c.players[0];
  return {
    source: "analytical",
    context: c,
    narrative: {
      headline,
      summary: summary.join(" "),
      turningPoints: c.points
        .slice(0, c.detail === "quick" ? 1 : 3)
        .map((point) => ({
          eventId: point.id,
          explanation: point.explanation,
        })),
      playerSpotlight:
        player && c.detail !== "quick"
          ? {
              playerId: player.id,
              explanation:
                player.name +
                " contributed " +
                (player.wickets
                  ? player.wickets +
                    (player.wickets === 1 ? " wicket." : " wickets.")
                  : player.runs + " runs."),
            }
          : null,
      watchNext: c.watch.slice(0, c.detail === "quick" ? 1 : 3),
    },
  };
}
