"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  Check,
  CircleHelp,
  Clock3,
  FastForward,
  List,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Scoreboard } from "./match-display";
import { MomentumChart } from "./momentum-chart";
import { CatchupDisplay, TurningTimeline } from "./catchup-display";
import {
  describeBall,
  intervalStart,
  over,
  result,
  scoreAt,
  type Ball,
  type MatchInfo,
} from "@/lib/cricket";
import {
  matchContext,
  momentum,
  turningPoints,
  watchNext,
  type CatchupRequest,
  type Detail,
  type Perspective,
} from "@/lib/analytics";
import { fallback, responseSchema, type CatchupResponse } from "@/lib/catchup";
import { useReplay } from "@/stores/replay";

type Interval = "3" | "5" | "manual" | "saved";
const speeds = [1, 2, 4, 8];

export function Dashboard({
  info,
  initial,
}: {
  info: MatchInfo;
  initial: Ball[];
}) {
  const store = useReplay();
  const ready = store.matchId === info.id;
  const events = ready ? store.events : initial;
  const position = events.length;
  const score = scoreAt(events, position, info.target);
  const finished = Boolean(result(score));
  const bookmark = ready ? store.bookmark : null;
  const perspective = ready ? store.perspective : "neutral";
  const detail = ready ? store.detail : "standard";
  const [interval, setIntervalChoice] = useState<Interval>("3");
  const [manual, setManual] = useState(0);
  const [summary, setSummary] = useState<CatchupResponse | null>(null);
  const [catchupBusy, setCatchupBusy] = useState(false);
  const [replayBusy, setReplayBusy] = useState(false);
  const [replayError, setReplayError] = useState("");
  const replayRequest = useRef<AbortController | null>(null);
  const catchupRequest = useRef<AbortController | null>(null);
  const start =
    interval === "manual"
      ? Math.min(manual, position)
      : interval === "saved" && bookmark
        ? Math.min(bookmark.delivery, position)
        : intervalStart(events, interval === "5" ? 5 : 3);

  const seek = useCallback(
    async (query: string) => {
      if (replayRequest.current) return;
      const controller = new AbortController();
      replayRequest.current = controller;
      setReplayBusy(true);
      setReplayError("");
      try {
        const response = await fetch(
          "/api/matches/" + info.id + "/replay?" + query,
          {
            signal: AbortSignal.any([
              controller.signal,
              AbortSignal.timeout(5000),
            ]),
          },
        );
        if (!response.ok) throw new Error("Replay unavailable");
        const { events: next } = (await response.json()) as { events: Ball[] };
        if (!controller.signal.aborted) {
          useReplay.getState().setEvents(next);
          if (result(scoreAt(next, next.length, info.target)))
            useReplay.getState().setPlaying(false);
        }
      } catch {
        if (!controller.signal.aborted) {
          useReplay.getState().setPlaying(false);
          setReplayError("Couldn’t load the next replay position. Try again.");
        }
      } finally {
        if (replayRequest.current === controller) {
          replayRequest.current = null;
          setReplayBusy(false);
        }
      }
    },
    [info.id, info.target],
  );

  useEffect(() => {
    useReplay.getState().reset(info.id, initial);
    return () => {
      replayRequest.current?.abort();
      replayRequest.current = null;
      catchupRequest.current?.abort();
      catchupRequest.current = null;
    };
  }, [info.id, initial]);

  useEffect(() => {
    if (!ready || !store.playing || finished || replayBusy) return;
    const timer = window.setTimeout(
      () => void seek("position=" + (position + 1)),
      1800 / store.speed,
    );
    return () => window.clearTimeout(timer);
  }, [ready, store.playing, store.speed, finished, replayBusy, position, seek]);

  function invalidate() {
    catchupRequest.current?.abort();
    catchupRequest.current = null;
    setCatchupBusy(false);
    setSummary(null);
  }

  function jump(query: string) {
    store.setPlaying(false);
    invalidate();
    void seek(query);
  }

  async function catchUp() {
    if (catchupRequest.current) return;
    const controller = new AbortController();
    catchupRequest.current = controller;
    const request: CatchupRequest = {
      matchId: info.id,
      start,
      end: position,
      perspective,
      detail,
    };
    const context = matchContext(info, events, request);
    setCatchupBusy(true);
    try {
      const response = await fetch("/api/catchup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
        signal: AbortSignal.any([
          controller.signal,
          AbortSignal.timeout(14000),
        ]),
      });
      if (!response.ok) throw new Error("Catch-up unavailable");
      const content = responseSchema.parse(await response.json());
      if (!controller.signal.aborted) setSummary({ ...content, context });
    } catch {
      if (!controller.signal.aborted) setSummary(fallback(context));
    } finally {
      if (catchupRequest.current === controller) {
        catchupRequest.current = null;
        setCatchupBusy(false);
      }
    }
  }

  const graph = useMemo(
    () => momentum(events, info.target),
    [events, info.target],
  );
  const points = useMemo(
    () => summary?.context.points ?? turningPoints(events, start),
    [summary, events, start],
  );
  const watching = watchNext(score, info, perspective);
  const highlights = summary?.context ?? { start, end: position };
  const savedActive = interval === "saved" && bookmark;
  return (
    <div className="wrap dashboard">
      <Link href="/#matches" className="back">
        <ArrowLeft size={16} /> Match centre
      </Link>
      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">T20 REPLAY DEMO</p>
          <h1>{info.title}</h1>
        </div>
        <span className="caption">
          <CircleHelp size={15} /> Historical replay · {info.date}
        </span>
      </div>
      <Scoreboard info={info} score={score} />
      <section className="panel transport" aria-label="Replay controls">
        <div className="transport-actions">
          <Button
            className="transport-play"
            variant="secondary"
            disabled={!ready || finished || (replayBusy && !store.playing)}
            onClick={() => store.setPlaying(!store.playing)}
          >
            {store.playing ? (
              <Pause size={15} fill="currentColor" />
            ) : (
              <Play size={15} fill="currentColor" />
            )}
            {store.playing ? "Pause" : "Play"}
          </Button>
          <Button
            variant="ghost"
            title="Next delivery"
            aria-label="Next delivery"
            disabled={!ready || replayBusy || finished}
            onClick={() => {
              store.setPlaying(false);
              void seek("position=" + (position + 1));
            }}
          >
            <FastForward size={17} />
          </Button>
          <Button
            variant="ghost"
            title="Restart chase"
            aria-label="Restart chase"
            disabled={!ready || replayBusy || !position}
            onClick={() => jump("position=0")}
          >
            <RotateCcw size={16} />
          </Button>
        </div>
        <div className="transport-settings">
          <label>
            Speed{" "}
            <select
              aria-label="Replay speed"
              value={store.speed}
              onChange={(event) => store.setSpeed(Number(event.target.value))}
            >
              {speeds.map((speed) => (
                <option key={speed} value={speed}>
                  {speed}×
                </option>
              ))}
            </select>
          </label>
          <label>
            Jump to{" "}
            <select
              aria-label="Jump to completed over"
              value=""
              disabled={!ready || replayBusy}
              onChange={(event) => {
                if (event.target.value) jump("over=" + event.target.value);
              }}
            >
              <option value="">Over</option>
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} overs
                </option>
              ))}
            </select>
          </label>
        </div>
        {replayError && (
          <p className="notice" role="alert">
            {replayError}
          </p>
        )}
      </section>
      <div className="dashboard-columns">
        <div className="column primary-column">
          <section className="panel dashboard-panel catchup-controls">
            <div className="panel-heading">
              <div className="heading-icon coral">
                <Sparkles size={20} />
              </div>
              <div>
                <h2>Catch me up</h2>
                <p>Rewind the part you missed.</p>
              </div>
            </div>
            <fieldset>
              <legend>
                <Users size={15} /> Who are you backing?
              </legend>
              <div className="segments perspectives">
                {(
                  [
                    ["neutral", "Neutral"],
                    ["batting", info.batting.short],
                    ["bowling", info.bowling.short],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={
                      key === "neutral"
                        ? "Neutral"
                        : key === "batting"
                          ? info.batting.name
                          : info.bowling.name
                    }
                    aria-pressed={perspective === key}
                    onClick={() => {
                      invalidate();
                      store.setPerspective(key as Perspective);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>
                <Clock3 size={15} /> Where did you leave off?
              </legend>
              <div className="segments">
                {(
                  [
                    ["3", "Last 3 overs"],
                    ["5", "Last 5 overs"],
                    ["manual", "Pick delivery"],
                    ...(bookmark ? [["saved", "Saved spot"]] : []),
                  ] as [Interval, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={interval === key}
                    onClick={() => {
                      invalidate();
                      if (key === "manual") setManual(start);
                      setIntervalChoice(key);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {interval === "manual" && (
                <label className="manual-field">
                  Last delivery watched
                  <select
                    value={start}
                    onChange={(event) => {
                      invalidate();
                      setManual(Number(event.target.value));
                    }}
                  >
                    <option value={0}>Start of chase</option>
                    {events.map((ball) => (
                      <option key={ball.id} value={ball.index}>
                        {ball.over} · delivery {ball.index}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </fieldset>
            <fieldset>
              <legend>
                <List size={15} /> Reading time
              </legend>
              <div className="segments reading">
                {(
                  [
                    ["quick", "Quick", "15 sec"],
                    ["standard", "Standard", "30 sec"],
                    ["detailed", "Detailed", "60 sec"],
                  ] as const
                ).map(([key, label, time]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={detail === key}
                    onClick={() => {
                      invalidate();
                      store.setDetail(key as Detail);
                    }}
                  >
                    {label}
                    <small>{time}</small>
                  </button>
                ))}
              </div>
            </fieldset>
            <Button
              className="catchup-button"
              disabled={
                catchupBusy ||
                !ready ||
                Boolean(savedActive && bookmark.delivery > position)
              }
              onClick={() => void catchUp()}
            >
              <Sparkles size={17} />
              {catchupBusy ? "Preparing catch-up…" : "Catch me up"}
              <span>
                {over(scoreAt(events, start, info.target).balls)}–
                {over(score.balls)} ov
              </span>
            </Button>
          </section>
          <div className="result-slot">
            <CatchupDisplay
              data={summary}
              busy={catchupBusy}
              behind={Boolean(summary && summary.context.end !== position)}
            />
          </div>
          <div className="turning-slot">
            <TurningTimeline points={points} summary={summary} />
          </div>
        </div>
        <div className="column secondary-column">
          <section className="panel dashboard-panel memory">
            <div className="panel-heading">
              <div className="heading-icon gold">
                <Bookmark size={18} />
              </div>
              <div>
                <h2>Fan Memory</h2>
                <p>Save your place before stepping away.</p>
              </div>
            </div>
            {bookmark && (
              <p className="bookmark-note">
                <Check size={16} />
                <span>
                  You last watched at over <b>{bookmark.over}</b>.{" "}
                  {bookmark.delivery < position
                    ? "Here is what you missed."
                    : "Play on to catch the next delivery."}
                </span>
              </p>
            )}
            <div className="memory-actions">
              {bookmark && (
                <Button
                  variant="secondary"
                  disabled={!ready || replayBusy}
                  onClick={() => {
                    invalidate();
                    setIntervalChoice("saved");
                    if (bookmark.delivery > position) {
                      store.setPlaying(false);
                      void seek("position=" + bookmark.delivery);
                    }
                  }}
                >
                  Use saved spot
                </Button>
              )}
              <Button
                variant={bookmark ? "ghost" : "secondary"}
                disabled={!ready}
                onClick={() => {
                  invalidate();
                  store.save({
                    matchId: info.id,
                    delivery: position,
                    over: over(score.balls),
                    perspective,
                    detail,
                    timestamp: Date.now(),
                  });
                  setIntervalChoice("saved");
                }}
              >
                <Bookmark size={15} />
                {bookmark ? "Update bookmark" : "I’m stepping away"}
              </Button>
              {bookmark && (
                <Button
                  variant="ghost"
                  title="Clear bookmark"
                  aria-label="Clear bookmark"
                  onClick={() => {
                    invalidate();
                    store.save(null);
                    if (interval === "saved") setIntervalChoice("3");
                  }}
                >
                  <X size={16} />
                </Button>
              )}
            </div>
          </section>
          <div className="momentum-slot">
            <MomentumChart
              points={graph}
              markers={points}
              start={Math.min(highlights.start, position)}
              end={Math.min(highlights.end, position)}
              perspective={perspective}
            />
          </div>
          {(!summary || summary.context.end !== position) && (
            <section className="panel dashboard-panel watch-panel">
              <div className="panel-heading">
                <div className="heading-icon teal">
                  <Target size={18} />
                </div>
                <div>
                  <h2>
                    {finished ? "Final match takeaway" : "What to watch next"}
                  </h2>
                  <p>At {over(score.balls)} overs</p>
                </div>
              </div>
              <ul>
                {watching.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </section>
          )}
          {summary && summary.context.players.length > 0 && (
            <section className="panel dashboard-panel contributions">
              <div className="panel-heading">
                <div className="heading-icon gold">
                  <Users size={18} />
                </div>
                <div>
                  <h2>Key contributions</h2>
                  <p>Within your catch-up interval</p>
                </div>
              </div>
              <ul>
                {summary.context.players.map((player) => (
                  <li key={player.id}>
                    <b>{player.name}</b>
                    <span>
                      {[
                        player.runs
                          ? player.runs + (player.runs === 1 ? " run" : " runs")
                          : "",
                        player.wickets
                          ? player.wickets +
                            (player.wickets === 1 ? " wkt" : " wkts")
                          : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="panel dashboard-panel commentary">
            <div className="panel-heading">
              <div className="heading-icon neutral">
                <List size={18} />
              </div>
              <div>
                <h2>Recent deliveries</h2>
                <p>Ball-by-ball replay</p>
              </div>
            </div>
            {position === 0 ? (
              <p className="muted empty-inline">
                Waiting for the first ball of the chase.
              </p>
            ) : (
              <ol>
                {events
                  .slice(-6)
                  .reverse()
                  .map((ball) => (
                    <li key={ball.id}>
                      <b>{ball.over}</b>
                      <span>{describeBall(ball)}</span>
                    </li>
                  ))}
              </ol>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
