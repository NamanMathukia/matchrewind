"use client";
import { create } from "zustand";
import { z } from "zod";
import type { Ball } from "@/lib/cricket";
import type { Detail, Perspective } from "@/lib/analytics";

const bookmarkSchema = z.object({
  matchId: z.string().max(40),
  delivery: z.number().int().min(0).max(300),
  perspective: z.enum(["batting", "bowling", "neutral"]),
  detail: z.enum(["quick", "standard", "detailed"]),
  timestamp: z.number().int().nonnegative(),
  over: z.string().max(10),
});
export type Bookmark = z.infer<typeof bookmarkSchema>;
const key = "matchrewind:fan-memory:v1";
type ReplayState = {
  matchId: string;
  events: Ball[];
  playing: boolean;
  speed: number;
  perspective: Perspective;
  detail: Detail;
  bookmark: Bookmark | null;
  reset: (matchId: string, events: Ball[]) => void;
  setEvents: (events: Ball[]) => void;
  setPlaying: (playing: boolean) => void;
  setSpeed: (speed: number) => void;
  setPerspective: (perspective: Perspective) => void;
  setDetail: (detail: Detail) => void;
  save: (bookmark: Bookmark | null) => void;
};
export function readBookmark(matchId: string): Bookmark | null {
  try {
    const parsed = bookmarkSchema.safeParse(
      JSON.parse(localStorage.getItem(key + ":" + matchId) ?? "null"),
    );
    return parsed.success && parsed.data.matchId === matchId
      ? parsed.data
      : null;
  } catch {
    return null;
  }
}
export const useReplay = create<ReplayState>((set) => ({
  matchId: "",
  events: [],
  playing: false,
  speed: 1,
  perspective: "neutral",
  detail: "standard",
  bookmark: null,
  reset: (matchId, events) => {
    const bookmark = readBookmark(matchId);
    set({
      matchId,
      events,
      bookmark,
      playing: false,
      speed: 1,
      perspective: bookmark?.perspective ?? "neutral",
      detail: bookmark?.detail ?? "standard",
    });
  },
  setEvents: (events) => set({ events }),
  setPlaying: (playing) => set({ playing }),
  setSpeed: (speed) => set({ speed }),
  setPerspective: (perspective) => set({ perspective }),
  setDetail: (detail) => set({ detail }),
  save: (bookmark) => {
    try {
      const storageKey =
        key + ":" + (bookmark?.matchId ?? useReplay.getState().matchId);
      if (bookmark) localStorage.setItem(storageKey, JSON.stringify(bookmark));
      else localStorage.removeItem(storageKey);
    } catch {
      /* A blocked storage write still preserves the in-session bookmark. */
    }
    set({ bookmark });
  },
}));
