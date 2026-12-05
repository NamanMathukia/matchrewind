import { z } from "zod";
import { replayProvider } from "@/data/replays";
import { apiError } from "@/lib/api";
const querySchema = z.union([
  z
    .object({
      position: z
        .string()
        .regex(/^\d{1,3}$/)
        .transform(Number),
    })
    .strict(),
  z
    .object({
      over: z
        .string()
        .regex(/^\d{1,2}$/)
        .transform(Number),
    })
    .strict(),
]);
export async function GET(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  const match = replayProvider.get((await params).matchId);
  if (!match) return apiError(404, "Match replay not found.");
  const input = querySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!input.success)
    return apiError(400, "Choose a delivery or completed over.");
  const position =
    "over" in input.data
      ? (match.boundaries.find(
          (item) => "over" in input.data && item.over === input.data.over,
        )?.index ?? match.chase.length)
      : Math.min(input.data.position, match.chase.length);
  if (("over" in input.data && input.data.over > 20) || position < 0)
    return apiError(422, "Replay position is outside this innings.");
  return Response.json({ events: match.chase.slice(0, position) });
}
