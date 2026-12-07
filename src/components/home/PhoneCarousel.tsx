"use client";

import { memo, useEffect, useRef, useState } from "react";
import { Link } from "@/lib/viewTransitions";
import { getReelState } from "@/lib/reel";
import { prefersReducedMotion } from "@/lib/motion";
import { ClosingLine } from "./ClosingLine";
import {
  Cover,
  href,
  useEntrance,
  useOpenProject,
  useReturnLanding,
  type CarouselProps,
} from "./carousel";

// Memoised here, not in carousel.tsx: a lead change doesn't re-render all
// 2N covers.
const RowCover = memo(Cover);

// Slower than the laptop's 96 px/s: a phone screen is a third as wide, so
// the same speed reads as a rush. A touch holds the row; it picks up again
// once the finger has been off it for RESUME_MS.
const DRIFT = 40;
const SETTLE = 4;
const FRICTION = 2.6;
const DRAG_SLOP = 6;
const RESUME_MS = 2400;
// With no entry ring, the row glides in from the right.
const GLIDE_MS = 1400;
const glideEase = (t: number) => 1 - Math.pow(1 - t, 4);

/**
 * The laptop carousel on the phone: statement and closing line at the top,
 * a row of project windows near the thumb that drifts left on a loop. A
 * finger holds it, a drag moves it, a flick throws it; tap opens the
 * project. The window nearest the left margin is the one being read: its
 * title and line sit above the row and swap as the next one takes its
 * place.
 */
export default function PhoneCarousel({ projects, contact, intro, rootRef }: CarouselProps) {
  const returning = useReturnLanding(projects);
  const { landingRef, placeRef } = returning;
  useEntrance(rootRef, landingRef);
  const open = useOpenProject();
  const count = projects.length;
  const items = [...projects, ...projects];
  const trackRef = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [lead, setLead] = useState(0);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduced = prefersReducedMotion();
    const top = reduced ? 0 : DRIFT;
    let glideOn = !reduced && getReelState() === "off";
    let x = 0;
    let speed = top;
    let last = performance.now();
    const start = last;
    let raf = 0;
    let fling = 0;
    let heldUntil = 0;
    let leadNow = 0;
    // Card offsets and widths, cached on resize instead of read for all 2N
    // cards every frame.
    let lefts: number[] = [];
    let widths: number[] = [];
    let set = 0;
    const measure = () => {
      const cards = Array.from(track.children) as HTMLElement[];
      lefts = cards.map((c) => c.offsetLeft);
      widths = cards.map((c) => c.offsetWidth);
      set = cards[count] ? lefts[count] - lefts[0] : track.scrollWidth / 2;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    // The way back: card k takes the lead's place, the row holds still (no
    // glide) until the clone has landed on it.
    placeRef.current = (k) => {
      measure();
      const card = track.children[k] as HTMLElement | undefined;
      if (!card || !lefts.length) return null;
      // Focusing a card (the tap that opened the project) can scroll the
      // clipped band sideways; the row's place is the transform alone.
      if (track.parentElement) track.parentElement.scrollLeft = 0;
      glideOn = false;
      speed = 0;
      x = -(lefts[k] - lefts[0]);
      track.style.transform = `translate3d(${x}px,0,0)`;
      leadNow = k;
      setLead(k);
      return card.querySelector<HTMLElement>("[data-cover]");
    };

    let press: { id: number; x: number; t: number; moved: boolean } | null = null;
    const onDown = (e: PointerEvent) => {
      const reel = getReelState();
      if (reel === "waiting" || reel === "playing") return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      press = { id: e.pointerId, x: e.clientX, t: performance.now(), moved: false };
      dragged.current = false;
      fling = 0;
    };
    const onMove = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      const dx = e.clientX - press.x;
      if (!press.moved && Math.abs(dx) < DRAG_SLOP) return;
      if (!press.moved) {
        press.moved = true;
        dragged.current = true;
        track.setPointerCapture(e.pointerId);
      }
      const t = performance.now();
      x += dx;
      fling = (dx / Math.max(1, t - press.t)) * 1000;
      press.x = e.clientX;
      press.t = t;
    };
    const onUp = (e: PointerEvent) => {
      if (!press || e.pointerId !== press.id) return;
      if (performance.now() - press.t > 80) fling = 0;
      press = null;
      heldUntil = performance.now() + RESUME_MS;
    };
    const onWheel = (e: WheelEvent) => {
      const reel = getReelState();
      if (reel === "waiting" || reel === "playing") return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : 1;
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      x -= d * unit;
      fling = 0;
      heldUntil = performance.now() + RESUME_MS;
    };
    track.addEventListener("pointerdown", onDown);
    track.addEventListener("pointermove", onMove);
    track.addEventListener("pointerup", onUp);
    track.addEventListener("pointercancel", onUp);
    track.addEventListener("wheel", onWheel, { passive: false });

    const frame = (now: number) => {
      const reel = getReelState();
      if (reel === "waiting" || reel === "playing") {
        last = now;
        raf = requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Held while a finger is on it, and for a moment after.
      const held = press !== null || now < heldUntil || landingRef.current;
      speed += ((held ? 0 : top) - speed) * Math.min(1, dt * SETTLE);
      if (!(press?.moved ?? false)) {
        x -= speed * dt;
        x += fling * dt;
        fling *= Math.exp(-FRICTION * dt);
      }
      // Wrap.
      if (set > 0) {
        let shift = 0;
        while (-(x + shift) >= set) shift += set;
        while (x + shift > 0) shift -= set;
        x += shift;
      }
      const t = glideOn ? Math.min(1, (now - start) / GLIDE_MS) : 1;
      const glide = (1 - glideEase(t)) * window.innerWidth;
      track.style.transform = `translate3d(${x + glide}px,0,0)`;
      // The lead: the window whose middle is closest to a window's width in
      // from the left edge, i.e. the one sitting where the first one starts.
      if (lefts.length) {
        const w = widths[0];
        let best = 0;
        let bestD = Infinity;
        for (let k = 0; k < lefts.length; k++) {
          const mid = lefts[k] + x + glide + widths[k] / 2;
          const d = Math.abs(mid - w / 2);
          if (d < bestD) {
            bestD = d;
            best = k % count;
          }
        }
        if (best !== leadNow) {
          leadNow = best;
          setLead(best);
        }
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      placeRef.current = null;
      cancelAnimationFrame(raf);
      ro.disconnect();
      track.removeEventListener("pointerdown", onDown);
      track.removeEventListener("pointermove", onMove);
      track.removeEventListener("pointerup", onUp);
      track.removeEventListener("pointercancel", onUp);
      track.removeEventListener("wheel", onWheel);
    };
  }, [count, landingRef, placeRef]);

  const shown = projects[lead] ?? projects[0];

  return (
    <div
      ref={rootRef}
      className="flex flex-col"
      style={{ minHeight: "calc(100svh - var(--header-height))" }}
    >
      <section className="px-margin pt-8">
        <h2 data-statement className="text-h3">
          {intro}
        </h2>
        {contact && (
          <div data-item className="mt-4">
            <p data-text className="text-sub text-primary">
              <ClosingLine contact={contact} />
            </p>
          </div>
        )}
      </section>

      <div className="min-h-6 flex-1" />

      {shown && (
        <div data-item className="px-margin pb-1">
          <div data-text aria-live="polite">
            <span key={shown._id} className="block overflow-hidden">
              <span className="block animate-[carousel-rise_420ms_cubic-bezier(0.23,1,0.32,1)_both] text-h3">
                {shown.title}
              </span>
            </span>
            <span
              key={`${shown._id}-line`}
              className="mt-1 min-h-[2lh] animate-[carousel-fade_420ms_cubic-bezier(0.23,1,0.32,1)_60ms_both] text-sub text-primary"
            >
              {shown.shortDescription}
            </span>
          </div>
        </div>
      )}

      {/* The row, down to the bottom edge: whole 16:10 windows (Ali 11-26:
          the full width must show, no crop), 90 % of the screen wide so they
          stand tall, flush and touching, the next one peeking at the right. */}
      <div data-item className="mt-3 h-[calc(90vw*0.625)] shrink-0 overflow-hidden">
        <div
          ref={trackRef}
          data-reveal
          data-lenis-prevent
          className="flex h-full w-max touch-pan-y select-none will-change-transform"
        >
          {items.map((project, i) => (
            <Link
              key={`${project._id}-${i}`}
              href={href(project)}
              data-card={i}
              aria-hidden={i >= count || undefined}
              tabIndex={i >= count ? -1 : undefined}
              draggable={false}
              className="block h-full w-[90vw] shrink-0"
              style={i === returning.index && returning.landing ? { visibility: "hidden" } : undefined}
              onClick={(e) => {
                if (dragged.current) {
                  dragged.current = false;
                  e.preventDefault();
                  return;
                }
                open(e, project);
              }}
            >
              <RowCover
                project={project}
                mark={i < count}
                priority={i === 0}
                frame="bleed"
                sizes="90vw"
                className="pointer-events-none h-full w-full"
              />
            </Link>
          ))}
        </div>
      </div>

      <style>{`@keyframes carousel-rise{from{transform:translateY(105%)}to{transform:none}}@keyframes carousel-fade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}`}</style>
    </div>
  );
}
