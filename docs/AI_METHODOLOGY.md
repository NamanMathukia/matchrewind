# AI methodology

## Facts and narrative

Given start and end delivery indices, the catch-up route uses the trusted scoring prefix to derive the position at both edges and the events in the half-open interval (start, end]. Runs, wickets, legal deliveries and extras are totals of that passage. Partnership runs reset at wickets and are measured only within the interval. Players are ranked by runs plus 18 per bowler-credited wicket, with run-outs excluded from bowler wickets.

Gemini 3.1 Flash-Lite receives that bounded context, up to three ranked events, eligible contributors and six observed commentary lines. Instructions constrain it to the supplied evidence, fan perspective and reading time. Numerical score fields come from the reducer. A Zod schema constrains output shape and length and checks references against the selected events and players. ID checks do not verify every natural-language claim. The key is confined to server-only modules and model errors are logged with a generic message.

When the provider is missing, unavailable, too slow, limited, or invalid, deterministic templates generate a clearly labeled analytical catch-up. A network failure also invokes templates locally using the delivered snapshot. Empty intervals bypass Gemini.

## Pressure index

During a chase, the pressure index is `clamp(36 + 6 × (required run rate - 8) + 3 × wickets lost + balls used / 12, 0, 100)`, rounded to a whole number. Completed chases resolve to 0 for a successful chase, 100 for a successful defence and 50 for a tie. Higher values indicate more batting pressure. These weights are transparent heuristics and have no calibrated probability interpretation.

## Event impact

Each ball can earn wicket points (43 plus twice wickets already down), ten more for breaking a stand of at least 30 within the interval, 26 for a boundary cluster, nine for an isolated boundary, 24 for three consecutive scoreless legal deliveries, 30 for crossing 40 in a stand and up to 28 for change in pressure. A delivery at or after 90 legal balls earns 12 additional points. The result ball earns 50 points. The final score is capped at 100. Only events scoring at least 29 qualify. The three highest scores are shown in match order with deterministically computed scores before and after each event.

The weights favor context over boundary count. The algorithm has no trained model, calibration dataset or performance benchmark. Separate testing with fan-labelled turning points would be needed to tune the weights.
