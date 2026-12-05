import { replayProvider } from "@/data/replays";
import { matchContext } from "@/lib/analytics";
import { apiError, boundedJson } from "@/lib/api";
import {
  fallback,
  requestSchema,
  validateNarrative,
  type CatchupResponse,
} from "@/lib/catchup";
import { generateNarrative, isGeminiConfigured } from "@/lib/gemini";

export const maxDuration = 15;
const inFlight = new Map<string, Promise<CatchupResponse>>();
const recent = new Map<string, { until: number; value: CatchupResponse }>();
const budgets = new Map<string, { until: number; count: number }>();

function allowAI(client: string) {
  const now = Date.now();
  for (const [key, item] of budgets) if (item.until <= now) budgets.delete(key);
  const bucket = budgets.get(client);
  if (bucket) {
    if (bucket.count >= 10) return false;
    bucket.count++;
    return true;
  }
  if (budgets.size >= 500 || inFlight.size >= 12) return false;
  budgets.set(client, { until: now + 60000, count: 1 });
  return true;
}

export async function POST(request: Request) {
  if (
    !request.headers
      .get("content-type")
      ?.toLowerCase()
      .startsWith("application/json")
  )
    return apiError(415, "Send a JSON request.");
  const parsed = requestSchema.safeParse(await boundedJson(request));
  if (!parsed.success)
    return apiError(400, "Choose a valid match, interval and fan perspective.");
  const input = parsed.data;
  const match = replayProvider.get(input.matchId);
  if (!match) return apiError(404, "Match replay not found.");
  if (input.start > input.end || input.end > match.chase.length)
    return apiError(
      422,
      "Choose a starting delivery at or before the replay position.",
    );
  const context = matchContext(match.info, match.chase, input);
  const analytical = fallback(context);
  const headers = { "Cache-Control": "no-store" };
  if (!context.deliveries || !isGeminiConfigured())
    return Response.json(analytical, { headers });
  const key = JSON.stringify(input);
  const cached = recent.get(key);
  if (cached && cached.until > Date.now())
    return Response.json(cached.value, { headers });
  const pending = inFlight.get(key);
  if (pending) return Response.json(await pending, { headers });
  const client = request.headers.get("x-real-ip")?.slice(0, 64) ?? "shared";
  if (inFlight.size >= 12 || !allowAI(client))
    return Response.json(analytical, { headers });
  const task = (async (): Promise<CatchupResponse> => {
    try {
      const narrative = validateNarrative(
        await generateNarrative(context),
        context,
      );
      return { source: "gemini", context, narrative };
    } catch {
      console.warn(
        "Catch-up used analytical fallback after an unavailable or invalid AI response.",
      );
      return analytical;
    }
  })();
  inFlight.set(key, task);
  try {
    const value = await task;
    if (recent.size >= 80) recent.delete(recent.keys().next().value!);
    recent.set(key, {
      until: Date.now() + (value.source === "gemini" ? 120000 : 10000),
      value,
    });
    return Response.json(value, { headers });
  } finally {
    inFlight.delete(key);
  }
}
