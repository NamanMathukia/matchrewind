import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  ChartNoAxesCombined,
  Play,
  Sparkles,
  TimerReset,
  Info,
} from "lucide-react";
import { replayProvider } from "@/data/replays";
import { momentum } from "@/lib/analytics";
import { scoreAt, scoreText } from "@/lib/cricket";
import { ReplayLabel, Scoreboard, TeamBadge } from "@/components/match-display";
import { buttonVariants } from "@/components/ui/button";

export default function Home() {
  const matches = replayProvider.list();
  const featured = replayProvider.get(matches[0].id)!;
  const visible = featured.chase.slice(0, featured.info.initial);
  const score = scoreAt(visible, visible.length, featured.info.target);
  const bars = momentum(visible, featured.info.target).filter(
    (_, i) => i % 4 === 0,
  );
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-content">
            <p className="eyebrow">
              <span /> YOUR CRICKET CATCH-UP
            </p>
            <h1>
              Miss the action.
              <br />
              <em>Not the experience.</em>
            </h1>
            <p className="hero-copy">
              Step back into the match. See what changed while you were away,
              who made the difference, and what to watch next.
            </p>
            <Link
              className={buttonVariants()}
              href={"/match/" + featured.info.id}
            >
              <Play size={17} fill="currentColor" /> Try live match replay{" "}
              <ArrowRight size={17} />
            </Link>
          </div>
          <div className="hero-preview">
            <div className="preview-label">
              <span>FEATURED REPLAY</span>
              <span>THE FINAL-OVER CHASE</span>
            </div>
            <Scoreboard info={featured.info} score={score} compact />
            <div className="preview-pressure panel">
              <div>
                <span>
                  <ChartNoAxesCombined size={16} /> Chase pressure
                </span>
                <small>0–100 index</small>
              </div>
              <div className="preview-bars" aria-hidden="true">
                {bars.map((point) => (
                  <i
                    key={point.index}
                    style={{ height: Math.max(8, point.pressure) + "%" }}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
      <section id="matches" className="wrap section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">REPLAY LIBRARY</p>
            <h2>Match centre</h2>
          </div>
          <span className="caption">T20 replay demonstrations</span>
        </div>
        <div className="match-grid">
          {matches.map((info) => {
            const match = replayProvider.get(info.id)!;
            const snapshot = scoreAt(match.chase, info.initial, info.target);
            return (
              <Link
                className="match-card panel"
                href={"/match/" + info.id}
                key={info.id}
              >
                <div className="card-top">
                  <ReplayLabel />
                  <span>T20 · {info.venue}</span>
                </div>
                <div className="fixture-teams">
                  <span>
                    <TeamBadge team={info.batting} />
                    <b>{info.batting.name}</b>
                    <strong>{scoreText(snapshot)}</strong>
                  </span>
                  <span>
                    <TeamBadge team={info.bowling} />
                    <b>{info.bowling.name}</b>
                    <strong>{info.firstScore}</strong>
                  </span>
                </div>
                <div className="card-bottom">
                  <div>
                    <h3>{info.title}</h3>
                    <p>{info.description}</p>
                  </div>
                  <span className="arrow-box">
                    <ArrowRight size={19} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
        <p className="data-note">
          <Info size={15} /> Historical ball-by-ball data from Cricsheet (ODC-By
          1.0). Playback simulates the live experience.
        </p>
      </section>
      <section className="wrap section how">
        <div className="section-heading">
          <div>
            <p className="eyebrow">HOW IT WORKS</p>
            <h2>Back in three steps</h2>
          </div>
        </div>
        <div className="steps">
          <article className="panel">
            <TimerReset />
            <h3>Pick up where you left off</h3>
            <p>
              Choose the last delivery you watched or select the last three or
              five overs.
            </p>
          </article>
          <article className="panel">
            <Sparkles />
            <h3>Catch up in your colours</h3>
            <p>
              Choose a team and get a rundown of wickets, pressure shifts, and
              the players behind them.
            </p>
          </article>
          <article className="panel">
            <Bookmark />
            <h3>Take a break</h3>
            <p>
              Save your spot with Fan Memory and return to the same match when
              you have time.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
