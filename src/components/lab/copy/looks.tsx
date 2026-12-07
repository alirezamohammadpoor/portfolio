"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT_CSS } from "@/lib/motion";
import CopyButton from "@/components/CopyButton";
import { Roll } from "./CopyLab";

/**
 * Copy feedback tried in place (Ali, 12-07): the About panel's "Copy my
 * email" and the home intro's "email" switch look from ?copy=, with a picker
 * at the foot of the page. Lab only; without ?copy= the site is unchanged.
 */
export const LOOKS = [
  { id: "pill", name: "Today" },
  { id: "swap", name: "1a Swap" },
  { id: "address", name: "1b Address" },
  { id: "letters", name: "1c Letters" },
  { id: "beside", name: "1d Beside" },
  { id: "toast", name: "Toast frost" },
  { id: "toast-pistachio", name: "Pistachio" },
  { id: "toast-soft", name: "Pistachio frost" },
  { id: "toast-dot", name: "Dot" },
  { id: "toast-ink", name: "Ink" },
] as const;

/** Toast looks (Ali, 12-07: "play with toast, colour, pistachio?"). */
const TOASTS: Record<string, { box: string; sub: string; dot?: boolean }> = {
  toast: { box: "frost-strong text-primary", sub: "text-primary" },
  // Solid pistachio, the colour of the A/B replay button and the clip meter.
  "toast-pistachio": { box: "bg-pistachio text-primary", sub: "text-primary" },
  // The soft frost token: pistachio at 65% over a 20px blur.
  "toast-soft": { box: "frost-soft text-primary", sub: "text-primary" },
  // Grey frost, with a pistachio dot as the only colour.
  "toast-dot": { box: "frost-strong text-primary", sub: "text-primary", dot: true },
  // Black capsule, pistachio word, the address in grey.
  "toast-ink": { box: "bg-primary text-pistachio", sub: "text-white" },
};
export type Look = (typeof LOOKS)[number]["id"];

const EVENT = "copy-look";

/** The look from ?copy=, kept in step across every copy control on the page. */
export function useCopyLook(): Look | null {
  const [look, setLook] = useState<Look | null>(null);
  useEffect(() => {
    const read = () => setLook(new URLSearchParams(location.search).get("copy") as Look | null);
    read();
    window.addEventListener(EVENT, read);
    return () => window.removeEventListener(EVENT, read);
  }, []);
  return look;
}

/** Floating picker, only while ?copy= is in the URL. */
export function CopyLookPicker() {
  const look = useCopyLook();
  if (!look) return null;
  const pick = (id: Look) => {
    const u = new URL(location.href);
    u.searchParams.set("copy", id);
    history.replaceState(history.state, "", u);
    window.dispatchEvent(new Event(EVENT));
  };
  return (
    <nav className="fixed bottom-6 left-1/2 z-[60] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 gap-1 overflow-x-auto rounded-full bg-white/90 p-1 text-sub shadow-lg">
      {LOOKS.map((x) => (
        <button
          key={x.id}
          type="button"
          onClick={() => pick(x.id)}
          className={`cursor-pointer rounded-full px-3 py-1.5 whitespace-nowrap ${look === x.id ? "bg-black text-white" : "text-primary"}`}
        >
          {x.name}
        </button>
      ))}
    </nav>
  );
}

function write(value: string) {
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

const SHADOW =
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-6px_rgb(0_0_0/0.14),0_28px_56px_-12px_rgb(0_0_0/0.16)]";

function Live({ on }: { on: boolean }) {
  return (
    <span aria-live="polite" className="sr-only">
      {on ? "Email copied" : ""}
    </span>
  );
}

type Props = {
  look: Look;
  value: string;
  /** The words on the control: "Copy my email" in the panel, "email" in a sentence. */
  label: string;
  className?: string;
  /** In running text: nothing holds space, so the sentence never gapes. */
  inline?: boolean;
};

export function CopyLook({ look, value, label, className = "", inline = false }: Props) {
  const [hover, setHover] = useState(false);
  const [copied, flash] = useFlag(1800);
  const [top, setTop] = useState(0);
  const onClick = () => {
    write(value);
    if (look.startsWith("toast")) {
      const bar = document.querySelector<HTMLElement>("[data-site-bar]");
      setTop((bar?.getBoundingClientRect().bottom ?? 80) + 12);
    }
    flash();
  };
  const base = {
    type: "button" as const,
    onClick,
    onMouseEnter: () => setHover(true),
    onMouseLeave: () => setHover(false),
    "aria-label": `Copy ${value}`,
  };
  const btn = `cursor-pointer text-left ${className}`;

  if (look === "pill") return <CopyButton value={value} label={label} className={btn} />;

  if (look === "swap")
    return (
      <button {...base} className={btn}>
        <span className="relative inline-grid overflow-hidden">
          {!inline && (
            <span className="invisible col-start-1 row-start-1 hidden desktop:inline">{value}</span>
          )}
          <span className="col-start-1 row-start-1">
            <Roll a={label} b={copied ? "Copied" : value} showB={copied || hover} />
          </span>
        </span>
        <Live on={copied} />
      </button>
    );

  if (look === "address")
    return (
      <button {...base} className={btn}>
        <Roll a={value} b="Copied" showB={copied} />
        <Live on={copied} />
      </button>
    );

  if (look === "letters") {
    const to = "Copied";
    let n = 0;
    while (n < to.length && label[n] === to[n]) n++;
    const char = (c: string, k: number, shown: boolean, dir: 1 | -1) => (
      <span
        key={k}
        className="inline-block whitespace-pre motion-reduce:!translate-y-0"
        style={{
          opacity: shown ? 1 : 0,
          translate: shown ? "0 0" : `0 ${dir * 70}%`,
          transition: `opacity 200ms ${EASE_OUT_CSS} ${k * 22}ms, translate 260ms ${EASE_OUT_CSS} ${k * 22}ms`,
        }}
      >
        {c}
      </span>
    );
    return (
      <button {...base} className={btn}>
        <span aria-hidden className="inline-flex overflow-hidden align-bottom">
          <span className="whitespace-pre">{label.slice(0, n)}</span>
          <span className="inline-grid">
            <span className="col-start-1 row-start-1">
              {[...label.slice(n)].map((c, k) => char(c, k, !copied, -1))}
            </span>
            <span className="col-start-1 row-start-1">
              {[...to.slice(n)].map((c, k) => char(c, k + 2, copied, 1))}
            </span>
          </span>
        </span>
        <span className="sr-only">{label}</span>
        <Live on={copied} />
      </button>
    );
  }

  if (look === "beside") {
    const show = hover || copied;
    const grey = (
      <span
        aria-hidden
        className="ml-2 text-secondary no-underline motion-reduce:!translate-x-0"
        style={{
          opacity: show ? 1 : 0,
          translate: show ? "0 0" : "-6px 0",
          transition: `opacity 200ms ${EASE_OUT_CSS}, translate 260ms ${EASE_OUT_CSS}`,
        }}
      >
        <Roll
          a={<span className="hidden desktop:inline">{value}</span>}
          b="Copied"
          showB={copied}
        />
      </span>
    );
    const control = (
      <button {...base} className={btn}>
        {label}
        <Live on={copied} />
      </button>
    );
    // Running text: the grey only takes room while it shows.
    if (inline)
      return (
        <>
          {control}
          {show && grey}
        </>
      );
    return (
      <span className="inline-flex items-baseline">
        {control}
        {grey}
      </span>
    );
  }

  // toast
  const tone = TOASTS[look] ?? TOASTS.toast;
  return (
    <>
      <button {...base} className={btn}>
        {label}
      </button>
      {createPortal(
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2"
          style={{ top }}
        >
          <div
            className={`${tone.box} flex h-10 items-center gap-2 rounded-full px-5 text-sub whitespace-nowrap desktop:text-body ${SHADOW} motion-reduce:!translate-y-0 motion-reduce:!scale-100`}
            style={{
              opacity: copied ? 1 : 0,
              translate: copied ? "0 0" : "0 -10px",
              scale: copied ? "1" : "0.92",
              transition: `opacity 240ms ${EASE_OUT_CSS}, translate 320ms ${EASE_OUT_CSS}, scale 320ms ${EASE_OUT_CSS}`,
            }}
          >
            {copied && (
              <>
                {tone.dot && <span aria-hidden className="size-2 rounded-full bg-pistachio" />}
                Email copied<span className={tone.sub}>{value}</span>
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
