/**
 * The way back to the previous project (Ali, 12-07, prototype): scrolling or
 * swiping back past slide 1 brings in the previous project's cover, which is
 * hidden at rest; the Pebble names it and the same hold (or a fresh swipe, or
 * a tap) opens it on its slide 1. On in previews and on localhost, off in
 * production until Ali has tried it.
 */
export const PREV_PROJECT = process.env.NEXT_PUBLIC_VERCEL_ENV !== "production";
