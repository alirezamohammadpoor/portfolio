import type { StartTransitionArgs } from "@/context/TransitionContext";
import { cloneSourceFromElement } from "@/lib/cloneSource";

/**
 * The way back (prototype): the name link on a project page flies the clip
 * being watched back into that project's card on the home carousel, the
 * reverse of the cover → project flight. On for local dev and the branch
 * previews, off on alirezamp.com until Ali has checked it.
 */
export const RETURN_FLIGHT = process.env.NEXT_PUBLIC_VERCEL_ENV !== "production";

/**
 * The clone source for the way back: what the centred card of the project
 * stage paints. Hidden pages (Activity keeps earlier ones in the DOM) have
 * no box and are skipped. Null when there is nothing to fly (no strip, a
 * clip without a frame yet), so the caller navigates plainly.
 */
export function returnFlightSource(slug: string): StartTransitionArgs | null {
  const strips = Array.from(document.querySelectorAll<HTMLElement>("[data-stage-strip]"));
  const strip = strips.find((el) => el.getBoundingClientRect().width > 0);
  if (!strip) return null;
  const box = strip.getBoundingClientRect();
  const mid = box.left + box.width / 2;
  let best: HTMLElement | null = null;
  let bestD = Infinity;
  for (const card of Array.from(strip.children) as HTMLElement[]) {
    const r = card.getBoundingClientRect();
    if (r.width === 0) continue;
    const d = Math.abs(r.left + r.width / 2 - mid);
    if (d < bestD) {
      bestD = d;
      best = card;
    }
  }
  const source = cloneSourceFromElement(best);
  return source ? { ...source, returnTo: slug } : null;
}
