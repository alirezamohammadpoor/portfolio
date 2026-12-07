"use client";

import { useSyncExternalStore, type ReactNode } from "react";

// The project page and the capsule bar share the top of the screen (Ali,
// 11-16): the stage publishes what the bar may show (title, the centred
// clip's A/B test, the details) and the bar renders it in its second row.
// `chrome` says which arrangement is on: "pill" is today's name pill on the
// stage, the others are the /lab/project directions.

export type StageChrome = "pill" | "docked" | "title" | "overlay";

/** The next project, while its cover is centred on the stage (or the
 * previous one, `back`, scrolled to past slide 1). */
export type BarNext = {
  title: string;
  /** The previous project: "Previous project", the arrow points back. */
  back?: boolean;
  /** The hold before the page moves on by itself is running. */
  holding: boolean;
  holdMs: number;
  go: () => void;
};

export type BarProject = {
  title: string;
  /** The centred clip's A/B test or clip label, null on a plain clip. */
  label: string | null;
  /** The A/B test's replay slot, when one is centred. */
  replay: ReactNode;
  detailsOpen: boolean;
  toggleDetails: () => void;
  closeDetails: () => void;
  /** The project's text, for a bar that opens the details inside itself. */
  details: ReactNode;
  /** Set while the next (or previous) project's cover is centred: the row names it. */
  next: BarNext | null;
  /** Back to the first card: the project was opened again from Work. */
  toStart: () => void;
};

/**
 * What the capsule does when a project opened from Work flies its preview
 * into card 1. Ali picked "fade" from /lab/open (11-17): the capsule fades
 * out and comes back once the page is up. null: a plain route change.
 *  shrink: the list fades, the window folds back while the video flies
 *  hold:   the window stays open (emptied) until the video has landed
 */
export type WorkOpen = "shrink" | "hold" | "fade" | null;

type State = { chrome: StageChrome; project: BarProject | null; workOpen: WorkOpen };

let state: State = { chrome: "docked", project: null, workOpen: "fade" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER: State = { chrome: "docked", project: null, workOpen: "fade" };

export function setBarProject(project: BarProject | null) {
  state = { ...state, project };
  emit();
}

export function setStageChrome(chrome: StageChrome) {
  if (state.chrome === chrome) return;
  state = { ...state, chrome };
  emit();
}

export function setWorkOpen(workOpen: WorkOpen) {
  if (state.workOpen === workOpen) return;
  state = { ...state, workOpen };
  emit();
}

export function useBarState(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER,
  );
}
