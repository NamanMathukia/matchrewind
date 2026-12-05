import type { CSSProperties } from "react";
import { Shield } from "lucide-react";
import {
  over,
  rate,
  remaining,
  requiredRate,
  result,
  scoreText,
  needed,
  type MatchInfo,
  type Score,
  type Team,
} from "@/lib/cricket";

export function TeamBadge({ team }: { team: Team }) {
  return (
    <span
      className="team-badge"
      style={{ "--team": team.color } as CSSProperties}
      aria-hidden="true"
    >
      <Shield size={31} />
      <b>{team.short}</b>
    </span>
  );
}

export function ReplayLabel({ complete = false }: { complete?: boolean }) {
  return (
    <span className="tag live-tag">
      <i className="pulse-dot" />
      {complete ? "Replay complete" : "Live replay"}
    </span>
  );
}

export function Scoreboard({
  info,
  score,
  compact = false,
}: {
  info: MatchInfo;
  score: Score;
  compact?: boolean;
}) {
  const outcome = result(score);
  const required = requiredRate(score);
  const current = rate(score.runs, score.balls);
  return (
    <section
      className={"scoreboard panel" + (compact ? " compact-score" : "")}
      aria-label="Match scoreboard"
    >
      <div className="score-top">
        <ReplayLabel complete={Boolean(outcome)} />
        <span>
          T20 <i /> {info.venue}
        </span>
      </div>
      <div className="score-teams">
        <div className="score-team">
          <TeamBadge team={info.batting} />
          <div>
            <div className="team-name">{info.batting.name}</div>
            <div className="score-number">
              {scoreText(score)} <span>{over(score.balls)} ov</span>
            </div>
          </div>
        </div>
        <span className="versus">vs</span>
        <div className="score-team opponent">
          <TeamBadge team={info.bowling} />
          <div>
            <div className="team-name">{info.bowling.name}</div>
            <div className="score-number">
              {info.firstScore} <span>1st inns</span>
            </div>
          </div>
        </div>
      </div>
      <div className="score-equation">
        {outcome === "chased" ? (
          <strong>
            {info.batting.short} won by {10 - score.wickets} wickets
          </strong>
        ) : outcome === "defended" ? (
          <strong>
            {info.bowling.short} won by {needed(score) - 1} runs
          </strong>
        ) : outcome === "tied" ? (
          <strong>Match tied</strong>
        ) : (
          <>
            <strong>
              {info.batting.short} need {needed(score)} from {remaining(score)}{" "}
              balls
            </strong>
            <span>Target {info.target}</span>
          </>
        )}
      </div>
      {!compact && (
        <dl className="score-metrics">
          <div>
            <dt>Target</dt>
            <dd>{info.target}</dd>
          </div>
          <div>
            <dt>Balls left</dt>
            <dd>{remaining(score)}</dd>
          </div>
          <div>
            <dt>Current rate</dt>
            <dd>{current?.toFixed(2) ?? "—"}</dd>
          </div>
          <div>
            <dt>Required rate</dt>
            <dd>{required?.toFixed(2) ?? "—"}</dd>
          </div>
        </dl>
      )}
    </section>
  );
}
