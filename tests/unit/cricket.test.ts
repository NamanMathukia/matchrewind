import { describe, expect, it } from "vitest";
import {
  intervalStart,
  over,
  rate,
  requiredRate,
  result,
  scoreInnings,
  type Delivery,
} from "@/lib/cricket";
import { impact, momentum, pressure, turningPoints } from "@/lib/analytics";
import { replayProvider } from "@/data/replays";

const batter = { id: "batter", name: "Batter" };
const bowler = { id: "bowler", name: "Bowler" };
const ball = (runs: number, extra: Partial<Delivery> = {}): Delivery => ({
  batter,
  bowler,
  runs,
  ...extra,
});
const fixture = replayProvider.get("final-over-chase")!;

describe("cricket scoring", () => {
  it("counts legal balls, wides, no-balls, byes and run-outs", () => {
    const events = scoreInnings(
      [
        ball(0, { extras: [{ kind: "wide", runs: 2 }] }),
        ball(4, { extras: [{ kind: "no-ball", runs: 1 }] }),
        ball(0, { extras: [{ kind: "bye", runs: 1 }] }),
        ball(1, { wicket: "run out" }),
      ],
      30,
    );
    expect(events.map((event) => event.after.balls)).toEqual([0, 0, 1, 2]);
    expect(events.at(-1)?.after).toEqual({
      balls: 2,
      runs: 9,
      wickets: 1,
      extras: 4,
      target: 30,
    });
    expect(events[0].over).toBe("0.1 wide");
    expect(over(12)).toBe("2.0");
  });

  it("computes rates and completes only on the target, all out or the legal-ball limit", () => {
    expect(rate(10, 6)).toBe(10);
    expect(
      requiredRate({
        runs: 100,
        wickets: 2,
        balls: 90,
        extras: 0,
        target: 151,
      }),
    ).toBeCloseTo(10.2);
    expect(scoreInnings([ball(4), ball(2), ball(6)], 5)).toHaveLength(2);
    expect(
      result(
        scoreInnings(
          Array.from({ length: 10 }, () => ball(0, { wicket: "bowled" })),
          8,
        ).at(-1)!.after,
      ),
    ).toBe("defended");
    const dots = Array.from({ length: 121 }, () => ball(0));
    expect(scoreInnings(dots, 1)).toHaveLength(120);
    expect(result(scoreInnings(dots, 1).at(-1)!.after)).toBe("tied");
  });

  it("reproduces both historical scorecards", () => {
    expect(fixture.info.firstScore).toBe("204/4");
    expect(fixture.chase.at(-1)?.after).toMatchObject({
      runs: 207,
      wickets: 7,
      balls: 120,
    });
    const collapse = replayProvider.get("middle-overs-collapse")!;
    expect(collapse.info.firstScore).toBe("111/10");
    expect(collapse.chase.at(-1)?.after).toMatchObject({
      runs: 95,
      wickets: 10,
      balls: 91,
    });
    expect(result(collapse.chase.at(-1)!.after)).toBe("defended");
  });
});

describe("interval analytics", () => {
  it("selects an interval by legal balls and preserves subsequent wides", () => {
    const events = scoreInnings(
      [
        ...Array.from({ length: 6 }, () => ball(1)),
        ball(0, { extras: [{ kind: "wide", runs: 1 }] }),
        ...Array.from({ length: 6 }, () => ball(1)),
      ],
      99,
    );
    expect(intervalStart(events, 1)).toBe(6);
    expect(intervalStart(events, 3)).toBe(0);
    expect(events.slice(6)).toHaveLength(7);
  });

  it("ranks a late wicket above an ordinary early boundary and bounds scores", () => {
    const early = scoreInnings([ball(4)], 210)[0];
    const events = scoreInnings(
      [
        ...Array.from({ length: 98 }, () => ball(1)),
        ball(0, { wicket: "bowled" }),
      ],
      210,
    );
    expect(
      impact(events.at(-1)!, events.slice(-7, -1), 98).score,
    ).toBeGreaterThan(impact(early, [], 4).score);
    const points = turningPoints(fixture.chase.slice(0, 100), 80);
    expect(points.length).toBeGreaterThan(0);
    expect(points.length).toBeLessThanOrEqual(3);
    expect(
      points.every((p) => p.index > 80 && p.index <= 100 && p.score <= 100),
    ).toBe(true);
  });

  it("tracks bounded pressure and terminal outcomes", () => {
    expect(
      pressure({ runs: 0, wickets: 0, balls: 0, extras: 0, target: null }),
    ).toBe(50);
    expect(pressure(fixture.chase.at(-1)!.after)).toBe(0);
    expect(
      momentum(fixture.chase.slice(0, 12), fixture.info.target),
    ).toHaveLength(13);
    expect(
      momentum(fixture.chase, fixture.info.target).every(
        (point) => point.pressure >= 0 && point.pressure <= 100,
      ),
    ).toBe(true);
  });
});
