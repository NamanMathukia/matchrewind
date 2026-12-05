"use client";
import { motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ChevronDown,
  CircleDot,
  Crosshair,
  Flame,
  Sparkles,
  Target,
  Trophy,
  UserRound,
} from "lucide-react";
import type { TurningPoint } from "@/lib/analytics";
import type { CatchupResponse } from "@/lib/catchup";

export function CatchupDisplay({
  data,
  busy,
  behind,
}: {
  data: CatchupResponse | null;
  busy: boolean;
  behind: boolean;
}) {
  const reduced = useReducedMotion();
  if (busy)
    return (
      <section className="panel dashboard-panel" aria-busy="true" role="status">
        <h2>Preparing your catch-up…</h2>
        <div className="skeleton summary-skeleton" />
        <div className="skeleton summary-skeleton short" />
      </section>
    );
  if (!data)
    return (
      <section className="panel dashboard-panel empty-catchup">
        <div className="heading-icon coral">
          <Sparkles size={19} />
        </div>
        <h2>Your rewind starts here</h2>
        <p>Choose what you missed and get the moments that shaped the chase.</p>
      </section>
    );
  const { context: c, narrative: n } = data;
  return (
    <motion.section
      className="panel dashboard-panel catchup-result"
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      aria-label="Catch-up summary"
    >
      <div className="result-top">
        <span className="tag source-tag">
          <Sparkles size={13} />
          {data.source === "gemini"
            ? "AI-generated explanation"
            : "Analytical catch-up"}
        </span>
        <small>
          {c.startOver}–{c.endOver} ov · through delivery {c.end}
        </small>
      </div>
      <h2>{n.headline}</h2>
      <p>{n.summary}</p>
      <dl className="summary-metrics">
        <div>
          <dt>Runs scored</dt>
          <dd>+{c.runs}</dd>
        </div>
        <div>
          <dt>Wickets lost</dt>
          <dd>{c.wickets}</dd>
        </div>
        <div>
          <dt>Pressure</dt>
          <dd>
            {c.pressureBefore} → {c.pressureAfter}
          </dd>
        </div>
      </dl>
      {behind && (
        <p className="notice">
          Replay has moved on. Select Catch me up to update this snapshot.
        </p>
      )}
      {n.playerSpotlight && (
        <div className="insight">
          <UserRound size={17} />
          <div>
            <b>Player spotlight</b>
            <p>{n.playerSpotlight.explanation}</p>
          </div>
        </div>
      )}
      <div className="insight">
        <Target size={17} />
        <div>
          <b>{c.outcome ? "Final match takeaway" : "What to watch next"}</b>
          <ul>
            {n.watchNext.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </div>
    </motion.section>
  );
}

const icons = {
  Wicket: Crosshair,
  Boundary: Flame,
  Partnership: UserRound,
  Pressure: Activity,
  Result: Trophy,
};

export function TurningTimeline({
  points,
  summary,
}: {
  points: TurningPoint[];
  summary: CatchupResponse | null;
}) {
  return (
    <section className="panel dashboard-panel">
      <div className="panel-heading">
        <div className="heading-icon coral">
          <Flame size={19} />
        </div>
        <div>
          <h2>Turning points</h2>
          <p>
            {summary
              ? "From your catch-up interval"
              : "Key moments in the selected interval"}
          </p>
        </div>
      </div>
      {points.length === 0 ? (
        <p className="muted empty-inline">
          No high-impact moments in this interval yet.
        </p>
      ) : (
        <ol className="timeline">
          {points.map((point) => {
            const Icon = icons[point.type];
            const text =
              summary?.narrative.turningPoints.find(
                (item) => item.eventId === point.id,
              )?.explanation ?? point.explanation;
            return (
              <li key={point.id}>
                <details className="turning-card">
                  <summary>
                    <span className="turn-icon">
                      <Icon size={16} />
                    </span>
                    <span className="turn-details">
                      <small>
                        {point.over} OV · {point.type}
                      </small>
                      <b>{point.player.name}</b>
                      <span>{text}</span>
                    </span>
                    <span className="impact">
                      <strong>{point.score}</strong>
                      <small>IMPACT</small>
                    </span>
                    <ChevronDown size={14} className="chevron" />
                  </summary>
                  <div className="turn-extra">
                    <span>
                      <CircleDot size={14} /> Score {point.before} →{" "}
                      {point.after}
                    </span>
                    <span>
                      <Activity size={14} /> Pressure {point.pressureBefore} →{" "}
                      {point.pressureAfter}
                    </span>
                    <p>{point.explanation}</p>
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
