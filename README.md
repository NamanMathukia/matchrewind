# MatchRewind AI

**Miss the action. Not the experience.**

Scoreboards tell cricket fans where the match stands. When work, class or travel interrupts a game, fans also need to know what changed, why it mattered and what to follow next. MatchRewind AI gives fans a catch-up for the exact deliveries they missed.

**Public demo URL** — `<add URL after Vercel deployment>`

## Try the replay

| Fixture                                             | Starting point          | What to explore          |
| --------------------------------------------------- | ----------------------- | ------------------------ |
| Kolkata Knight Riders vs Gujarat Titans, 9 Apr 2023 | 15 overs into the chase | A steep final-over chase |
| Kolkata Knight Riders vs Punjab Kings, 15 Apr 2025  | 13 overs into the chase | A middle-overs collapse  |

Play, pause, restart, step one ball, adjust speed, or jump to an over. Choose a last-watched delivery or a three- or five-over window, then select your team and a reading length. Catch-up combines a written summary, ranked turning points, player contributions and a pressure chart. **Fan Memory** saves your spot and preferences in the current browser.

## Screenshots

### Match centre

![Match centre with the two available T20 fixtures](docs/screenshots/match-centre.png)

### Replay dashboard

![Desktop replay dashboard with catch-up results](docs/screenshots/replay-desktop.png)

[Mobile replay dashboard](docs/screenshots/replay-mobile.png)

## Local development

Use Node.js 22 or 24 and npm. The default analytical mode needs no credentials.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The app runs in analytical mode when no key is present.

For Gemini, copy `.env.example` to `.env.local`, create an API key in [Google AI Studio](https://aistudio.google.com/app/apikey), and set `GEMINI_API_KEY`. `GEMINI_MODEL` optionally overrides [Gemini 3.1 Flash-Lite](https://aistudio.google.com/docs/models/gemini-3.1-flash-lite), the default structured-output model. Restart the development server after editing configuration. Keep the key in server-side environment variables.

## Architecture

```mermaid
flowchart LR
  A[Bundled Cricsheet fixtures] --> B[Replay provider and scoring]
  B --> C[Observed replay prefix]
  C --> D[Zustand controls and Recharts UI]
  D --> E[Catch-up request with delivery indices]
  E --> F[Route validation and trusted interval analysis]
  B --> F
  F --> G[Gemini structured explanation]
  F --> H[Analytical templates]
  G --> I[Zod and reference checks]
  I --> J[Snapshot response]
  I -->|Provider or validation failure| H
  H --> J
```

The stack uses Next.js App Router, React, strict TypeScript, Tailwind CSS, a shadcn-style Button primitive, Lucide, Framer Motion, Recharts, Zustand, Zod and the official Google GenAI SDK. Vitest tests scoring and API behavior, and Playwright runs the key journey at desktop and mobile sizes.

```text
src/app/          Pages and route handlers
src/components/   Replay dashboard, charts and UI
src/data/         Cricsheet fixtures and provider
src/lib/          Scoring, analysis, schemas and Gemini
src/stores/       Replay preferences and browser bookmarks
tests/           Unit, integration and browser scenarios
docs/            Technical notes, data attribution and screenshots
.github/         Continuous integration
```

See [architecture](docs/ARCHITECTURE.md), [AI methodology](docs/AI_METHODOLOGY.md), [product decisions](docs/PRODUCT_DECISIONS.md) and [data sources](docs/DATA_SOURCES.md).

## Verification

```bash
npm run format:check
npm run lint
npm run typecheck
npm run test
npm run build
npx playwright install chromium
npm run test:e2e
```

The Playwright suite launches the production build on port 3210 and explicitly runs without Gemini credentials. Integration tests mock Gemini. To regenerate the README screenshots, run Playwright with `CAPTURE_REPLAY=1` in the environment.

## Publish on GitHub and deploy to Vercel

This folder can be its own repository. If it sits inside a larger checkout, initialise Git from this directory to keep unrelated projects out of the submission.

1. Create an empty GitHub repository. From this directory run `git init -b main`, `git add .`, and `git commit -m "Build MatchRewind AI"`. Inspect `git status` before committing.
2. Set the new repository as the remote with `git remote add origin https://github.com/<owner>/<repo>.git`, then run `git push -u origin main`.
3. In Vercel, choose **Add New → Project**, import the repository, and use the **Next.js** preset. The package engine range selects Node.js 24 on Vercel. Keep the standard install and build commands. See [Vercel’s Node.js runtime settings](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
4. Optionally add `GEMINI_API_KEY` and `GEMINI_MODEL` in Vercel's project environment variables. Deploy, then check `/api/health` and run through a replay and catch-up.
5. Replace the URL placeholder in this README and [SUBMISSION.md](SUBMISSION.md) once the public app is available.

## Credits and limitations

Historical cricket data comes from [Cricsheet](https://cricsheet.org/downloads/) under the [Open Data Commons Attribution 1.0 license](https://opendatacommons.org/licenses/by/1-0/). Application code is [MIT licensed](LICENSE). MatchRewind AI is an independent recruitment project.

The product simulates the second innings of two bundled IPL fixtures. It has no live feed, video or accounts. The momentum index is a heuristic. Gemini prose can still contain factual errors even when its structure and references pass validation. Browser bookmarks stay on the device. An optional next iteration would add a live feed adapter, account-backed memory and stricter prose verification.
