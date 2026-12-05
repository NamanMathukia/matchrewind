import Link from "next/link";
import { ArrowLeft } from "lucide-react";
export const metadata = { title: "Methodology" };
export default function About() {
  return (
    <article className="wrap prose-page">
      <Link href="/" className="back">
        <ArrowLeft size={16} /> Match centre
      </Link>
      <p className="eyebrow">ABOUT MATCHREWIND AI</p>
      <h1>How the catch-up works</h1>
      <p className="intro">
        A score tells you where the match stands. MatchRewind helps you
        understand how it got there when work, class, or travel interrupted your
        viewing.
      </p>
      <section className="panel">
        <h2>Replay and scoring</h2>
        <p>
          The app replays the chase of two historical IPL fixtures. The
          first-innings score sets the target. Legal deliveries advance the
          over, wides and no-balls add extras, and the chase ends when the
          target is reached or the batting side runs out of wickets or
          deliveries.
        </p>
      </section>
      <section className="panel">
        <h2>Turning points and pressure</h2>
        <p>
          The turning-point score weighs wickets, clusters of boundaries or dot
          balls, partnerships, and changes in chase pressure. Late events and
          results can score higher. The chart uses a heuristic from 0 to 100
          based on required run rate, wickets lost, and balls used. Higher means
          more pressure on the batting side. It has no win probability
          calibration.
        </p>
      </section>
      <section className="panel">
        <h2>Where AI helps</h2>
        <p>
          The server reconstructs the interval from bundled deliveries. Gemini
          turns the computed facts into a short explanation for your selected
          perspective. The app checks the structured output and verifies that
          referenced events and players belong to the selected passage.
        </p>
        <p>
          If Gemini is unavailable or its output fails validation, deterministic
          templates use the same match context to make an analytical catch-up.
          Each catch-up identifies which mode generated it.
        </p>
      </section>
      <section className="panel">
        <h2>Data and Fan Memory</h2>
        <p>
          Both demonstrations replay historical IPL matches using bundled
          Cricsheet ball-by-ball data. Playback simulates a live match. Replay
          progress is controlled by the visitor. Fan Memory stores your saved
          position and preferences in this browser. MatchRewind AI is an
          independent recruitment project.
        </p>
        <p>
          Data from <a href="https://cricsheet.org/downloads/">Cricsheet</a>,
          licensed under{" "}
          <a href="https://opendatacommons.org/licenses/by/1-0/">
            Open Data Commons Attribution 1.0
          </a>
          .
        </p>
      </section>
    </article>
  );
}
