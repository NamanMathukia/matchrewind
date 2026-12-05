import { beforeEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/catchup/route";
import { GET as matches } from "@/app/api/matches/route";
import { GET as replay } from "@/app/api/matches/[matchId]/replay/route";
import { GET as health } from "@/app/api/health/route";
import { fallback } from "@/lib/catchup";
import type { MatchContext } from "@/lib/analytics";
import { generateNarrative, isGeminiConfigured } from "@/lib/gemini";

vi.mock("@/lib/gemini", () => ({
  generateNarrative: vi.fn(),
  isGeminiConfigured: vi.fn(),
}));

const id = "final-over-chase";
const base = {
  matchId: id,
  start: 70,
  end: 89,
  perspective: "neutral",
  detail: "standard",
};
const post = (body: unknown) =>
  POST(
    new Request("http://localhost/api/catchup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(isGeminiConfigured).mockReturnValue(false);
});

it("serves a valid catch-up without provider credentials", async () => {
  const response = await post(base);
  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    source: "analytical",
    context: { start: 70, end: 89 },
  });
  expect(generateNarrative).not.toHaveBeenCalled();
  expect(await health().json()).toEqual({
    status: "ok",
    geminiConfigured: false,
  });
});

it("rejects unknown matches, reversed ranges, out-of-bounds positions, and untrusted stats", async () => {
  expect((await post({ ...base, matchId: "unknown" })).status).toBe(404);
  expect((await post({ ...base, start: 90 })).status).toBe(422);
  expect((await post({ ...base, end: 299 })).status).toBe(422);
  expect((await post({ ...base, runs: 999 })).status).toBe(400);
  expect((await post({ ...base, matchId: "x".repeat(1400) })).status).toBe(400);
});

it("uses Gemini with bounded historical context and deduplicates concurrent identical requests", async () => {
  vi.mocked(isGeminiConfigured).mockReturnValue(true);
  vi.mocked(generateNarrative).mockImplementation(
    async (context: MatchContext) => {
      expect(context.end).toBe(90);
      expect(
        context.points.every((point) => point.index > 71 && point.index <= 90),
      ).toBe(true);
      expect(context.outcome).toBeNull();
      return fallback(context).narrative;
    },
  );
  const requests = await Promise.all([
    post({ ...base, start: 71, end: 90 }),
    post({ ...base, start: 71, end: 90 }),
  ]);
  expect((await requests[0].json()).source).toBe("gemini");
  expect((await requests[1].json()).source).toBe("gemini");
  expect(generateNarrative).toHaveBeenCalledTimes(1);
});

it("recovers from quota errors and malformed or future-referencing output", async () => {
  vi.mocked(isGeminiConfigured).mockReturnValue(true);
  vi.mocked(generateNarrative).mockRejectedValueOnce(new Error("quota"));
  vi.mocked(generateNarrative).mockResolvedValueOnce({
    headline: "incomplete",
  });
  vi.mocked(generateNarrative).mockImplementationOnce(
    async (context: MatchContext) => ({
      ...fallback(context).narrative,
      turningPoints: [{ eventId: "ball-120", explanation: "Future winner." }],
    }),
  );
  for (const end of [91, 92, 93])
    expect(await (await post({ ...base, end })).json()).toMatchObject({
      source: "analytical",
      context: { end },
    });
});

it("returns only the requested replay prefix and keeps results out of match listings", async () => {
  const listing = await matches().json();
  expect(listing.matches[0]).not.toHaveProperty("chase");
  expect(listing.matches[0]).not.toHaveProperty("boundaries");
  const response = await replay(
    new Request("http://localhost/api/matches/" + id + "/replay?position=19"),
    { params: Promise.resolve({ matchId: id }) },
  );
  const { events } = await response.json();
  expect(events).toHaveLength(19);
  expect(events.at(-1).index).toBe(19);
});
