import { expect, test } from "@playwright/test";

test("opens a match, replays the chase, personalises a catch-up, and restores Fan Memory", async ({
  page,
}, testInfo) => {
  const browserErrors: string[] = [];
  page.on("pageerror", (error) => browserErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Match centre" }),
  ).toBeVisible();
  if (process.env.CAPTURE_REPLAY && testInfo.project.name === "desktop")
    await page.screenshot({
      path: "docs/screenshots/match-centre.png",
      fullPage: true,
      scale: "css",
    });
  await page.getByRole("link", { name: /Try live match replay/ }).click();
  await expect(
    page.getByRole("heading", { name: "The final-over chase" }),
  ).toBeVisible();
  await expect(
    page.getByText("Historical replay", { exact: false }),
  ).toBeVisible();
  const scoreboard = page.getByRole("region", { name: "Match scoreboard" });
  await expect(scoreboard).toContainText("15.0 ov");
  await page.getByLabel("Replay speed").selectOption("8");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await expect(scoreboard).not.toContainText("15.0 ov");
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Play", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Last 5 overs" }).click();
  const batting = page.getByRole("button", {
    name: "Kolkata Knight Riders",
    exact: true,
  });
  await batting.click();
  await expect(batting).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /Catch me up/ }).click();
  await expect(
    page.getByRole("region", { name: "Catch-up summary" }),
  ).toContainText("Analytical catch-up");
  await expect(
    page.getByRole("heading", { name: "Turning points" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(page.viewportSize()!.width);
  if (process.env.CAPTURE_REPLAY) {
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.screenshot({
      path: "docs/screenshots/replay-" + testInfo.project.name + ".png",
      fullPage: true,
      scale: "css",
    });
  }
  await page.getByRole("button", { name: "I’m stepping away" }).click();
  await expect(page.getByText(/You last watched at over/)).toBeVisible();
  await page.reload();
  await expect(batting).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Use saved spot" }).click();
  await expect(
    page.getByRole("button", { name: "Saved spot", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /Catch me up/ })).toBeEnabled();
  await page.getByRole("button", { name: "Next delivery" }).click();
  await expect(
    page.getByText("Here is what you missed.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Catch me up/ }).click();
  await expect(
    page.getByRole("region", { name: "Catch-up summary" }),
  ).toContainText("Analytical catch-up");
  await page.getByRole("button", { name: "Clear bookmark" }).click();
  await expect(page.getByText(/You last watched at over/)).toHaveCount(0);
  expect(browserErrors).toEqual([]);
});

test("jumps to a completed over, reveals the result on the final delivery, then restarts", async ({
  page,
}) => {
  await page.goto("/match/final-over-chase");
  await page.getByLabel("Jump to completed over").selectOption("20");
  await expect(page.getByText("Replay complete")).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Match scoreboard" }),
  ).toContainText("KKR won by 3 wickets");
  await expect(
    page.getByRole("heading", { name: "Final match takeaway" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Next delivery" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Restart chase" }).click();
  await expect(
    page.getByRole("region", { name: "Match scoreboard" }),
  ).toContainText("0.0 ov");
  await expect(
    page.getByText("Waiting for the first ball of the chase."),
  ).toBeVisible();
});

test("uses the local analytical fallback when the catch-up route is unreachable", async ({
  page,
}) => {
  await page.goto("/match/middle-overs-collapse");
  await page.getByRole("button", { name: "Pick delivery" }).click();
  await page.getByLabel("Last delivery watched").selectOption("60");
  await page.getByRole("button", { name: /Detailed/ }).click();
  await page.route("**/api/catchup", (route) => route.abort());
  await page.getByRole("button", { name: /Catch me up/ }).click();
  const catchup = page.getByRole("region", { name: "Catch-up summary" });
  await expect(catchup).toContainText("Analytical catch-up");
  await expect(catchup).toContainText("wickets fell within six deliveries");
});
