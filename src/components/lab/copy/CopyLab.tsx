"use client";

import type React from "react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT_CSS } from "@/lib/motion";

type Variant = "today" | "swap" | "toast" | "ring";

const VARIANTS: { id: Variant; name: string; note: string }[] = [
  { id: "today", name: "Today", note: "Pistachio pill, uppercase tooltip above." },
  {
    id: "swap",
    name: "Text swap",
    note: "Hover shows the address in place of the label. Click: Copied, in the bar's type.",
  },
  {
    id: "toast",
    name: "Pebble toast",
    note: "A small frost capsule, the bar's shadow, rises under the bar: Email copied.",
  },
  {
    id: "ring",
    name: "Saturn ring",
    note: "The label rolls to Copied and the 26.7° ring with its gap draws once beside it.",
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
function Roll({ a, b, showB }: { a: React.ReactNode; b: React.ReactNode; showB: boolean }) {
  const t = `opacity 220ms ${EASE_OUT_CSS}, translate 220ms ${EASE_OUT_CSS}`;
  return (
    <span className="relative inline-grid overflow-hidden text-left">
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

/** Saturn's ring alone at its 26.7° opening (ry/rx = sin 26.7° ≈ 0.45), the
 * loader mark from the ring brief: outer edge, Cassini gap, inner edge. No
 * planet: at text size a planet in it reads as an eye. Drawn once on copy. */
function Ring() {
  const rx = 10;
  const ry = rx * 0.449;
  const arc = (k: number, sweep: 0 | 1) =>
    `M ${-rx * k} 0 A ${rx * k} ${ry * k} 0 0 ${sweep} ${rx * k} 0`;
  return (
    <svg
      viewBox="-11 -6 22 12"
      className="h-[0.8em] w-[1.5em] shrink-0 overflow-visible"
      aria-hidden
    >
      <path
        d={arc(1, 1)}
        pathLength={1}
        className="ring-draw"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <path
        d={arc(0.82, 1)}
        pathLength={1}
        className="ring-draw ring-draw-late"
        fill="none"
        stroke="currentColor"
        strokeWidth={0.7}
        opacity={0.5}
      />
      <path
        d={arc(1, 0)}
        pathLength={1}
        className="ring-draw"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
      />
      <path
        d={arc(0.82, 0)}
        pathLength={1}
        className="ring-draw ring-draw-late"
        fill="none"
        stroke="currentColor"
        strokeWidth={0.7}
        opacity={0.5}
      />
    </svg>
  );
}

function RingCopy({ email }: { email: string }) {
  const [copied, flash] = useFlag(1800);
  const [play, setPlay] = useState(0);
  return (
    <button
      type="button"
      onClick={() => {
        copy(email);
        setPlay((p) => p + 1);
        flash();
      }}
      aria-label="Copy my email"
      className={`${copied ? "" : LINK} cursor-pointer text-left text-primary`}
    >
      <Roll
        a="Copy my email"
        b={
          <span className="inline-flex items-center gap-1.5">
            Copied
            {play > 0 && <Ring key={play} />}
          </span>
        }
        showB={copied}
      />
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
            {v === "toast" && <ToastCopy email={email} anchor={panel} />}
            {v === "ring" && <RingCopy email={email} />}
          </div>
        </div>
      </div>

      <p className="mx-auto mt-24 max-w-[38rem] text-center text-sub text-secondary desktop:text-body">
        {note}
      </p>

      <nav className="fixed bottom-6 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-white/90 p-1 text-sub shadow-lg desktop:text-body">
        {VARIANTS.map((x, i) => (
          <button
            key={x.id}
            type="button"
            onClick={() => pick(x.id)}
            className={`cursor-pointer rounded-full px-3 py-1.5 whitespace-nowrap ${v === x.id ? "bg-black text-white" : "text-primary"}`}
          >
            {i}. {x.name}
          </button>
        ))}
      </nav>
    </main>
  );
}
