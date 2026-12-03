import { useSyncExternalStore } from "react";

// Lab only (/lab/next-thumb, Ali 12-03): the frame of the next project's
// cover in the Pebble. "now" is what is live; the others are the
// alternatives to pick from. Module state, so it survives client
// navigation into a project page and a reload resets it.

export type NextThumb = "now" | "strip" | "tile" | "square" | "print";

export type NextThumbSpec = {
  name: string;
  note: string;
  w: number;
  h: number;
  /** Corner radius in px (999 = round ends). */
  radius: number;
  /** Margin before the thumb: negative pulls it toward the Pebble's edge. */
  lead: number;
  /** Space between the thumb and the title. */
  gap: number;
  /** A hairline inside the edge, so a pale cover still has an edge. */
  ring?: boolean;
};

export const NEXT_THUMBS: Record<NextThumb, NextThumbSpec> = {
  now: {
    name: "Now",
    note: "Live: 44×28, round ends, nudged 8 px toward the corner.",
    w: 44,
    h: 28,
    radius: 999,
    lead: -8,
    gap: 12,
  },
  strip: {
    name: "Strip",
    note: "The film strip's own thumb: 16:10 at 44×28, 2 px corners, on the hairline's edge.",
    w: 44,
    h: 28,
    radius: 2,
    lead: -4,
    gap: 12,
  },
  tile: {
    name: "Tile",
    note: "As tall as the two lines: 16:10 at 64×40, 4 px corners.",
    w: 64,
    h: 40,
    radius: 4,
    lead: -4,
    gap: 14,
  },
  square: {
    name: "Square",
    note: "A 40 px square crop of the cover, 4 px corners.",
    w: 40,
    h: 40,
    radius: 4,
    lead: -4,
    gap: 12,
  },
  print: {
    name: "Print",
    note: "Square corners and a hairline inside the edge: 16:10 at 56×35.",
    w: 56,
    h: 35,
    radius: 0,
    lead: -4,
    gap: 12,
    ring: true,
  },
};

let variant: NextThumb = "now";
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function setNextThumb(v: NextThumb) {
  if (v === variant) return;
  variant = v;
  listeners.forEach((l) => l());
}

export function useNextThumb(): NextThumb {
  return useSyncExternalStore(
    subscribe,
    () => variant,
    () => "now" as const,
  );
}
