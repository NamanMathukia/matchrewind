import { afterEach, expect, it, vi } from "vitest";
import { matchContext } from "@/lib/analytics";
import { fallback, narrativeSchema, validateNarrative } from "@/lib/catchup";
import { replayProvider } from "@/data/replays";
import { readBookmark, useReplay } from "@/stores/replay";

const match = replayProvider.get("middle-overs-collapse")!;
const base = {
  matchId: match.info.id,
  start: 55,
  end: 85,
  perspective: "neutral",
  detail: "standard",
} as const;
const context = matchContext(match.info, match.chase, base);
afterEach(() => vi.unstubAllGlobals());

it("validates event and player references inside the known interval", () => {
  const { narrative } = fallback(context);
  expect(validateNarrative(narrative, context)).toEqual(narrative);
  expect(() =>
    validateNarrative(
      {
        ...narrative,
        turningPoints: [
          { eventId: "ball-120", explanation: "A future delivery." },
        ],
      },
      context,
    ),
  ).toThrow("event reference");
  expect(() =>
    validateNarrative(
      {
        ...narrative,
        playerSpotlight: {
          playerId: "unknown",
          explanation: "An unseen player.",
        },
      },
      context,
    ),
  ).toThrow("player reference");
  expect(narrativeSchema.safeParse({ headline: "Incomplete" }).success).toBe(
    false,
  );
});

it("changes the narrative for detail and perspective while preserving score facts", () => {
  const build = (
    detail: "quick" | "standard" | "detailed",
    perspective: "batting" | "bowling",
  ) =>
    fallback(
      matchContext(match.info, match.chase, { ...base, detail, perspective }),
    );
  const quick = build("quick", "batting");
  const detailed = build("detailed", "bowling");
  expect(detailed.narrative.summary.length).toBeGreaterThan(
    quick.narrative.summary.length,
  );
  expect(quick.narrative.summary).toContain("Your side");
  expect(detailed.narrative.summary).toContain("Your bowlers");
  expect(quick.context.runs).toBe(detailed.context.runs);
  expect(
    fallback(matchContext(match.info, match.chase, { ...base, start: 85 }))
      .narrative.summary,
  ).toContain("no new deliveries");
});

it("restores a match-scoped bookmark and ignores malformed storage", () => {
  const values = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  });
  const matchId = match.info.id;
  const bookmark = {
    matchId,
    delivery: 65,
    perspective: "bowling",
    detail: "quick",
    timestamp: 1,
    over: "10.2",
  } as const;
  useReplay.getState().reset(matchId, []);
  useReplay.getState().save(bookmark);
  useReplay.getState().reset(matchId, []);
  expect(useReplay.getState()).toMatchObject({
    bookmark,
    perspective: "bowling",
    detail: "quick",
  });
  expect(readBookmark("other-match")).toBeNull();
  values.set("matchrewind:fan-memory:v1:" + matchId, "broken");
  expect(readBookmark(matchId)).toBeNull();
});
