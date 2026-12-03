import { useSyncExternalStore } from "react";

// Lab only (/lab/next-thumb, Ali 12-03): the frame of the next project's
// cover in the Pebble. "now" is what is live; the others are the
// alternatives to pick from. Module state, so it survives client
// navigation into a project page and a reload resets it.

export type NextThumb = "now" | "strip" | "tile" | "square" | "print" | "none" | "preview" | "banner" | "bleed";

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
  /** A preview of the cover across the Pebble, over the title row, instead
   * of a thumb in it: "inset" keeps the hairline's margins, "bleed" runs
   * edge to edge. `aspect` is its width / height. */
  preview?: { fit: "inset" | "bleed"; aspect: number };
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
  none: {
    name: "No image",
    note: "No cover in the Pebble: the card under it already shows the next project. Title, Next project and the arrow only.",
    w: 0,
    h: 0,
    radius: 0,
    lead: 0,
    gap: 0,
  },
  preview: {
    name: "Preview",
    note: "The cover as a preview across the Pebble, 16:10 on the hairline's margins, 4 px corners; title, Next project and arrow under it.",
    w: 0,
    h: 0,
    radius: 4,
    lead: 0,
    gap: 0,
    preview: { fit: "inset", aspect: 16 / 10 },
  },
  banner: {
    name: "Banner",
    note: "A lower preview: the cover cropped to 2:1 on the hairline's margins, 4 px corners.",
    w: 0,
    h: 0,
    radius: 4,
    lead: 0,
    gap: 0,
    preview: { fit: "inset", aspect: 2 },
  },
  bleed: {
    name: "Bleed",
    note: "The preview edge to edge, 16:10, square corners; the Pebble's own edge frames it.",
    w: 0,
    h: 0,
    radius: 0,
    lead: 0,
    gap: 0,
    preview: { fit: "bleed", aspect: 16 / 10 },
  },
};

/** A sharper still for a preview: the thumb's Sanity URL asks for 160 px. */
export const previewSrc = (src: { image?: string; video?: string }) =>
  src.image ? { ...src, image: src.image.replace(/([?&])w=\d+/, "$1w=960") } : src;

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
