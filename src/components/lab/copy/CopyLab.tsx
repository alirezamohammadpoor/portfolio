"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT_CSS } from "@/lib/motion";

type Variant = "today" | "swap" | "address" | "letters" | "beside" | "toast" | "ring";

const VARIANTS: { id: Variant; name: string; note: string }[] = [
  { id: "today", name: "Today", note: "Pistachio pill, uppercase tooltip above." },
  {
    id: "swap",
    name: "1a Swap",
    note: "Hover rolls the label to the address. Click rolls it to Copied.",
  },
  {
    id: "address",
    name: "1b Address",
    note: "The address is the link. Click rolls it to Copied, then back. Nothing on hover but the dim.",
  },
  {
    id: "letters",
    name: "1c Letters",
    note: "Cop stays put; the rest of Copy my email rolls away letter by letter and ied rolls in.",
  },
  {
    id: "beside",
    name: "1d Beside",
    note: "The label stays. Hover: the address fades in grey after it. Click: the grey address rolls to Copied.",
  },
  {
    id: "toast",
    name: "Toast",
    note: "Saved for later notifications: a frost capsule under the bar.",
  },
  {
    id: "ring",
    name: "Ring",
    note: "The 26.7° ring draws around the label, then tightens into a Copied pill.",
  },
];

const LINK = "w-fit hover:opacity-60 transition-opacity duration-150";
const SHADOW =
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-6px_rgb(0_0_0/0.14),0_28px_56px_-12px_rgb(0_0_0/0.16)]";

function copy(value: string) {
  try {
    navigator.clipboard?.writeText(value).catch(() => {});
  } catch {}
}

function useFlag(ms: number): [boolean, () => void] {
  const [on, setOn] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (t.current) clearTimeout(t.current);
    },
    [],
  );
  return [
    on,
    () => {
      setOn(true);
      if (t.current) clearTimeout(t.current);
      t.current = setTimeout(() => setOn(false), ms);
    },
  ];
}

/** Two labels stacked in one grid cell: the box keeps the wider one, the
 * shown one slides up into place (a short roll, like a counter). */
export function Roll({
  a,
  b,
  showB,
  center = false,
}: {
  a: React.ReactNode;
  b: React.ReactNode;
  showB: boolean;
  center?: boolean;
}) {
  const t = `opacity 220ms ${EASE_OUT_CSS}, translate 220ms ${EASE_OUT_CSS}`;
  return (
    <span
      className={`relative inline-grid overflow-hidden ${center ? "justify-items-center text-center" : "text-left"}`}
    >
      <span
        className="col-start-1 row-start-1 motion-reduce:!translate-y-0"
        style={{ transition: t, opacity: showB ? 0 : 1, translate: showB ? "0 -60%" : "0 0" }}
      >
        {a}
      </span>
      <span
        aria-hidden={!showB}
        className="col-start-1 row-start-1 motion-reduce:!translate-y-0"
        style={{ transition: t, opacity: showB ? 1 : 0, translate: showB ? "0 0" : "0 60%" }}
      >
        {b}
      </span>
    </span>
  );
}

function SwapCopy({ email }: { email: string }) {
  const [hover, setHover] = useState(false);
  const [copied, flash] = useFlag(1600);
  return (
    <button
      type="button"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => {
        copy(email);
        flash();
      }}
      aria-label="Copy my email"
      className="cursor-pointer text-left text-primary"
    >
      {/* The cell is as wide as the address, so nothing beside it moves. */}
      <span className="relative inline-grid overflow-hidden">
        <span className="invisible col-start-1 row-start-1 hidden desktop:inline">{email}</span>
        <span className="col-start-1 row-start-1">
          <Roll a="Copy my email" b={copied ? "Copied" : email} showB={copied || hover} />
        </span>
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
}

function ToastCopy({ email, anchor }: { email: string; anchor: HTMLElement | null }) {
  const [copied, flash] = useFlag(1800);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          copy(email);
          flash();
        }}
        className={`${LINK} cursor-pointer text-left text-primary`}
      >
        Copy my email
      </button>
      {anchor &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none absolute top-full left-1/2 mt-3 -translate-x-1/2"
          >
            <div
              className={`frost-strong flex h-10 items-center gap-2 rounded-full px-5 whitespace-nowrap text-primary ${SHADOW} motion-reduce:!translate-y-0 motion-reduce:!scale-100`}
              style={{
                opacity: copied ? 1 : 0,
                translate: copied ? "0 0" : "0 -10px",
                scale: copied ? "1" : "0.92",
                transition: `opacity 240ms ${EASE_OUT_CSS}, translate 320ms ${EASE_OUT_CSS}, scale 320ms ${EASE_OUT_CSS}`,
              }}
            >
              {copied ? (
                <>
                  Email copied<span className="text-secondary">{email}</span>
                </>
              ) : null}
            </div>
          </div>,
          anchor,
        )}
    </>
  );
}

const OPEN = 0.449; // sin 26.7°: Saturn's ring opening, ry / rx
const ease = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Box = { w: number; h: number };
type Shape = { w: number; h: number; r: number };

/** The ring at the 26.7° opening that just holds the label's box. */
function ringFor({ w, h }: Box): Shape {
  const rx = Math.sqrt((w / 2) ** 2 + (h / 2 / OPEN) ** 2) + 4;
  return { w: rx * 2, h: rx * 2 * OPEN, r: 0 };
}
/** The pill the ring tightens into: the label plus the bar's padding. */
function pillFor({ w, h }: Box): Shape {
  return { w: w + 28, h: h + 12, r: 0 };
}

/**
 * Saturn's ring as the portfolio's mark around a control (Ali, 12-07): on
 * copy the ring draws around the label at its 26.7° opening, Cassini gap and
 * all, then tightens into a pill that holds "Copied", then lets go. One rAF
 * tween drives an SVG rect whose corner radius equals half its height, so the
 * same shape is an ellipse when wide and tall, a pill when it hugs the text.
 */
function RingCopy({ email }: { email: string }) {
  const btn = useRef<HTMLButtonElement>(null);
  const outer = useRef<SVGRectElement>(null);
  const inner = useRef<SVGRectElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const raf = useRef(0);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const place = (
    el: SVGRectElement | null,
    s: { w: number; h: number },
    cx: number,
    cy: number,
  ) => {
    if (!el) return;
    el.setAttribute("x", String(cx - s.w / 2));
    el.setAttribute("y", String(cy - s.h / 2));
    el.setAttribute("width", String(s.w));
    el.setAttribute("height", String(s.h));
    // rx = w/2, ry = h/2 is an ellipse; as the shape narrows to a pill, rx
    // falls to h/2 so the ends stay round and the long sides go straight.
    const ry = s.h / 2;
    el.setAttribute("rx", String(Math.max(ry, Math.min(s.w / 2, (s as Shape).r || s.w / 2))));
    el.setAttribute("ry", String(ry));
  };

  const run = () => {
    const b = btn.current;
    const o = outer.current;
    const i = inner.current;
    const g = svg.current;
    if (!b || !o || !i || !g) return;
    cancelAnimationFrame(raf.current);
    const box = { w: b.offsetWidth, h: b.offsetHeight };
    const ring = ringFor(box);
    const pill = pillFor(box);
    const W = ring.w + 8;
    const H = Math.max(ring.h, pill.h) + 8;
    g.setAttribute("viewBox", `0 0 ${W} ${H}`);
    g.style.width = `${W}px`;
    g.style.height = `${H}px`;
    const cx = W / 2;
    const cy = H / 2;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Beats (ms): draw the ring 0-520, hold 80, tighten 600-960, hold the
    // pill to 2200, fade by 2500.
    const DRAW = 520;
    const T0 = 600;
    const T1 = 960;
    const HOLD = 2200;
    const END = 2500;
    const start = performance.now();
    setCopied(false);
    setBusy(true);
    o.style.strokeDasharray = "1";
    const frame = (now: number) => {
      const t = reduce ? Math.max(now - start, T1) : now - start;
      const d = ease(Math.min(1, t / DRAW));
      const k = t < T0 ? 0 : ease(Math.min(1, (t - T0) / (T1 - T0)));
      const shape = {
        w: lerp(ring.w, pill.w, k),
        h: lerp(ring.h, pill.h, k),
        r: lerp(ring.w / 2, pill.h / 2, k),
      };
      place(o, shape, cx, cy);
      // The Cassini gap: a fainter inner edge, 82% of the ring, that folds
      // into the outer line as the ring becomes a pill.
      const gap = lerp(0.82, 1, k);
      place(i, { w: shape.w * gap, h: shape.h * gap, r: shape.r * gap } as Shape, cx, cy);
      o.style.strokeDashoffset = String(1 - d);
      // Drawn: drop the dash so the start point leaves no seam.
      if (d >= 1) o.style.strokeDasharray = "none";
      i.style.strokeDashoffset = String(1 - ease(Math.max(0, Math.min(1, (t - 120) / DRAW))));
      i.style.opacity = String(0.45 * (1 - k));
      if (t >= T0 + 120) setCopied(true);
      const fade = t < HOLD ? 1 : Math.max(0, 1 - (t - HOLD) / (END - HOLD));
      g.style.opacity = String(fade);
      if (t >= HOLD) setCopied(false);
      if (t < END) raf.current = requestAnimationFrame(frame);
      else setBusy(false);
    };
    raf.current = requestAnimationFrame(frame);
  };

  return (
    <span className="relative inline-flex items-center justify-center">
      <svg
        ref={svg}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible text-primary"
        style={{ opacity: 0 }}
      >
        <rect
          ref={inner}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={0.75}
          strokeDasharray={1}
        />
        <rect
          ref={outer}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          strokeDasharray={1}
        />
      </svg>
      <button
        ref={btn}
        type="button"
        onClick={() => {
          copy(email);
          run();
        }}
        aria-label="Copy my email"
        className={`${busy ? "" : LINK} relative cursor-pointer text-left text-primary`}
      >
        <span className="relative inline-grid">
          {/* Keeps the button as wide as its label while Copied shows, so
              the pill is sized from the label it replaced. */}
          <span className="invisible col-start-1 row-start-1">Copy my email</span>
          <span className="col-start-1 row-start-1 grid">
            <Roll a="Copy my email" b="Copied" showB={copied} center />
          </span>
        </span>
        <span aria-live="polite" className="sr-only">
          {copied ? "Email copied" : ""}
        </span>
      </button>
    </span>
  );
}

/** 1b: the address is the label; a click rolls it to Copied. */
function AddressCopy({ email }: { email: string }) {
  const [copied, flash] = useFlag(1600);
  return (
    <button
      type="button"
      onClick={() => {
        copy(email);
        flash();
      }}
      aria-label={`Copy ${email}`}
      className={`${copied ? "" : LINK} cursor-pointer text-left text-primary`}
    >
      <Roll a={email} b="Copied" showB={copied} />
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
}

/** 1c: the letters both words share stay; the rest roll one by one. */
function LettersCopy({ email }: { email: string }) {
  const [copied, flash] = useFlag(1600);
  const from = "Copy my email";
  const to = "Copied";
  let n = 0;
  while (n < to.length && from[n] === to[n]) n++;
  const stem = from.slice(0, n);
  const out = [...from.slice(n)];
  const inn = [...to.slice(n)];
  const step = 22;
  const char = (c: string, k: number, shown: boolean, dir: 1 | -1) => (
    <span
      key={k}
      className="inline-block whitespace-pre motion-reduce:!translate-y-0"
      style={{
        opacity: shown ? 1 : 0,
        translate: shown ? "0 0" : `0 ${dir * 70}%`,
        transition: `opacity 200ms ${EASE_OUT_CSS} ${k * step}ms, translate 260ms ${EASE_OUT_CSS} ${k * step}ms`,
      }}
    >
      {c}
    </span>
  );
  return (
    <button
      type="button"
      onClick={() => {
        copy(email);
        flash();
      }}
      aria-label="Copy my email"
      className={`${copied ? "" : LINK} cursor-pointer text-left text-primary`}
    >
      <span aria-hidden className="inline-flex overflow-hidden">
        <span className="whitespace-pre">{stem}</span>
        <span className="inline-grid">
          <span className="col-start-1 row-start-1">
            {out.map((c, k) => char(c, k, !copied, -1))}
          </span>
          <span className="col-start-1 row-start-1">
            {inn.map((c, k) => char(c, k + 2, copied, 1))}
          </span>
        </span>
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
}

/** 1d: the label stays. Hover shows the address in grey after it; a click
 * rolls the grey address to Copied. Phones (no hover) see only Copied. */
function BesideCopy({ email }: { email: string }) {
  const [hover, setHover] = useState(false);
  const [copied, flash] = useFlag(1800);
  const show = hover || copied;
  return (
    <button
      type="button"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onClick={() => {
        copy(email);
        flash();
      }}
      aria-label="Copy my email"
      className="inline-flex cursor-pointer items-baseline gap-2 text-left text-primary"
    >
      <span className={copied ? "" : "transition-opacity duration-150 hover:opacity-60"}>
        Copy my email
      </span>
      <span
        aria-hidden
        className="text-secondary motion-reduce:!translate-x-0"
        style={{
          opacity: show ? 1 : 0,
          translate: show ? "0 0" : "-6px 0",
          transition: `opacity 200ms ${EASE_OUT_CSS}, translate 260ms ${EASE_OUT_CSS}`,
        }}
      >
        <Roll
          a={<span className="hidden desktop:inline">{email}</span>}
          b="Copied"
          showB={copied}
        />
      </span>
      <span aria-live="polite" className="sr-only">
        {copied ? "Email copied" : ""}
      </span>
    </button>
  );
}

function TodayCopy({ email }: { email: string }) {
  const [hover, setHover] = useState(false);
  const [copied, flash] = useFlag(1800);
  return (
    <span className="relative inline-flex items-center">
      <span
        className={`pointer-events-none absolute bottom-full left-1/2 mb-1 hidden -translate-x-1/2 items-center rounded-full bg-pistachio px-4 pt-[7px] pb-[5px] text-sub uppercase whitespace-nowrap text-primary transition-opacity duration-200 desktop:flex ${hover || copied ? "opacity-100" : "opacity-0"}`}
      >
        {copied ? "Copied" : "Click to copy"}
      </span>
      <span
        className={`pointer-events-none absolute -inset-x-3 -inset-y-[5px] rounded-full transition-colors duration-300 desktop:!bg-transparent ${copied ? "bg-pistachio" : ""}`}
      />
      <button
        type="button"
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        onClick={() => {
          copy(email);
          flash();
        }}
        className={`${LINK} relative cursor-pointer text-left text-primary`}
      >
        <span className="desktop:hidden">{copied ? "Copied" : "Copy my email"}</span>
        <span className="hidden desktop:inline">Copy my email</span>
      </button>
    </span>
  );
}

export default function CopyLab({ email }: { email: string }) {
  const [v, setV] = useState<Variant>("swap");
  const [panel, setPanel] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(location.search).get("v") as Variant | null;
    if (q && VARIANTS.some((x) => x.id === q)) setV(q);
  }, []);
  const pick = (id: Variant) => {
    setV(id);
    const u = new URL(location.href);
    u.searchParams.set("v", id);
    history.replaceState(null, "", u);
  };
  const note = VARIANTS.find((x) => x.id === v)?.note;

  return (
    <main className="min-h-dvh bg-[#e4e4e4] px-4 pt-32 pb-40 desktop:pt-40">
      {/* A still of the About panel's foot, in the bar's own frost and
          shadow, so each direction is seen where it lives. */}
      <div
        ref={setPanel}
        className={`relative mx-auto w-full max-w-[38rem] rounded-[var(--bar-r-open)] text-sub desktop:text-body ${SHADOW}`}
      >
        <div className="frost-strong absolute inset-0 -z-10 rounded-[inherit]" />
        <div className="px-6 pt-6 pb-6 desktop:px-8 desktop:pb-8">
          <p className="text-h3 text-primary">
            I&apos;m Ali, a frontend developer based in Stockholm.
          </p>
          <div className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-primary">
            <a className={LINK} href="https://github.com/alirezamohammadpoor">
              LinkedIn
            </a>
            <a className={LINK} href="https://github.com/alirezamohammadpoor">
              GitHub
            </a>
            {v === "today" && <TodayCopy email={email} />}
            {v === "swap" && <SwapCopy email={email} />}
            {v === "address" && <AddressCopy email={email} />}
            {v === "letters" && <LettersCopy email={email} />}
            {v === "beside" && <BesideCopy email={email} />}
            {v === "toast" && <ToastCopy email={email} anchor={panel} />}
            {v === "ring" && <RingCopy email={email} />}
          </div>
        </div>
      </div>

      <p className="mx-auto mt-24 max-w-[38rem] text-center text-sub text-secondary desktop:text-body">
        {note}
      </p>

      <nav className="fixed bottom-6 left-1/2 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full bg-white/90 p-1 text-sub shadow-lg desktop:text-body">
        {VARIANTS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            onClick={() => pick(x.id)}
            className={`cursor-pointer rounded-full px-3 py-1.5 whitespace-nowrap ${v === x.id ? "bg-black text-white" : "text-primary"}`}
          >
            {x.name}
          </button>
        ))}
      </nav>
    </main>
  );
}
