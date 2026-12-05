# Match data and attribution

Contains information from [Cricsheet's Indian Premier League ball-by-ball dataset](https://cricsheet.org/downloads/ipl_json.zip), made available under the [Open Data Commons Attribution License v1.0](https://opendatacommons.org/licenses/by/1-0/). See the [Cricsheet licensing page](https://cricsheet.org/licensing/).

| Bundled source | Historical match                                      |
| -------------- | ----------------------------------------------------- |
| `1359487.json` | Gujarat Titans vs Kolkata Knight Riders, 9 April 2023 |
| `1473468.json` | Punjab Kings vs Kolkata Knight Riders, 15 April 2025  |

The original JSON files and archive license are included in `src/data/matches`, along with the archive notice and fixture entries. MatchRewind's server transforms the original balls into normalized delivery and score data. The app replays the chase and uses the first innings to calculate the target. The fixture timing is driven by the playback controls. Team initials and UI colors are authored for this project.
