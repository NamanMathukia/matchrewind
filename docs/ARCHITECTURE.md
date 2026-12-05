# Architecture

## Product and platform

MatchRewind targets the gap between the score and the meaning of the score. A fan supplies a last-watched position and receives a summary of the passage that followed. Next.js provides static landing, methodology and starting replay pages plus Node.js route handlers for advancing the replay and producing catch-ups. Vercel can run both without a separate service.

## Replay and scoring

The server-only provider validates the two bundled Cricsheet JSON fixtures and maps their deliveries onto the domain types. The score reducer sums bat runs and extras, increments the wicket count for dismissals, and treats wides and no-balls as illegal deliveries. Byes and leg-byes still count as legal balls unless the same delivery includes a no-ball. The first innings establishes the second-innings target. The chase ends on reaching the target, exhausting the ball allocation, or losing ten wickets. A tied regulation innings is shown as a tie. Run rates are six times runs divided by legal balls remaining or used, as appropriate.

The replay dashboard receives only the historical prefix up to its displayed position. The replay route returns a prefix on each step or jump. Each requested over maps to the legal delivery completing it. If the chase ended before that over, a jump goes to the terminal snapshot. The player timer uses one pending timeout and one in-flight replay request. A catch-up captures its start, end and preferences when submitted. The interface keeps that snapshot through playback, shows when it is behind the scoreboard, and cancels requests when the user changes the interval or preferences.

The catch-up route accepts bounded identifiers, indices and enums and calculates all facts using trusted fixtures. It treats the supplied end as the selected replay position. Historical results remain publicly discoverable and API callers can deliberately seek ahead by choosing an end. The dashboard, interval analytics and model context stay within the selected replay boundaries.

## Serving and persistence

Zustand holds the current replay and settings. Fan Memory saves one bookmark per fixture in LocalStorage, reads it after mount, and validates it before restoration. Plot and score data are derived from observed deliveries. Storage failure leaves the bookmark usable for the current session. The production deployment requires no writable server filesystem or database.

The catch-up endpoint validates and caps request bodies, rejects unknown matches and invalid ranges, and applies best-effort budgets to model calls. In-flight work and a small expiry-based response cache are per instance. The provider timeout and local browser fallback keep the feature responsive under failure. Deployments with substantial traffic could replace the per-instance budget with a managed gateway and use a shared cache or queue. If distributed replay traffic warrants it, the replay endpoint can return increments using a validated cursor instead of sending a short prefix each time.

## Scope

The adapter supports the two bundled standard-length fixtures and the dismissal and extras types they require. Other formats, rain revisions, penalty runs, and tournament super overs need an extended data adapter and scoring context. Team marks are local initials and colors. No official logos or video are included.
