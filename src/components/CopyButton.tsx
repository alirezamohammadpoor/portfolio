"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT_CSS } from "@/lib/motion";

interface CopyButtonProps {
  value: string;
  label: string;
  /** What the toast says, before the value: "Email copied", "Password copied". */
  toast?: string;
  className?: string;
}

const DEFAULT_CLASS = "link-underline text-sub uppercase text-primary cursor-pointer";

/** The capsule bar's own shadow, so the toast reads as part of the bar. */
const SHADOW =
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-6px_rgb(0_0_0/0.14),0_28px_56px_-12px_rgb(0_0_0/0.16)]";

const SHOW_MS = 1800;

/**
 * A link-styled button that copies `value`. The feedback (Ali, 12-07, picked
 * in /lab/copy) is a small toast in the bar's grey frost that drops just
 * under the capsule: a pistachio dot, "Email copied" and the value in black,
 * then it folds back up. The label itself never changes, so nothing beside it
 * moves.
 */
export default function CopyButton({
  value,
  label,
  toast = "Copied",
  className = DEFAULT_CLASS,
}: CopyButtonProps) {
  const [shown, setShown] = useState(false);
  const [top, setTop] = useState(0);
  const [host, setHost] = useState<HTMLElement | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const handleCopy = () => {
    // execCommand path for the contexts without the async clipboard API
    // (plain http previews, some in-app webviews) and for a rejected write.
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
      } catch {}
      document.body.removeChild(ta);
    };
    try {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(value).catch(fallback);
      } else {
        fallback();
      }
    } catch {
      fallback();
    }

    // Under the capsule wherever it is (open panel or resting bar).
    const bar = document.querySelector<HTMLElement>("[data-site-bar]");
    setTop((bar?.getBoundingClientRect().bottom ?? 64) + 12);
    // The toast lives on <body> (the bar and its panels clip their
    // content). The first copy mounts it; the next frame shows it, so the
    // drop-in plays even then.
    if (!host) setHost(document.body);
    requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), SHOW_MS);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`${label} (${value})`}
        className={`border-0 bg-transparent p-0 ${className}`}
      >
        {/* data-animate: useInlineAnimation's SplitText entrance on /about.
            The text never changes, so its split DOM stays valid. */}
        <span data-animate>{label}</span>
      </button>
      {host &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed left-1/2 z-[60] -translate-x-1/2"
            style={{ top }}
          >
            <div
              className={`frost-strong flex h-10 items-center gap-2 rounded-full px-5 text-sub whitespace-nowrap text-primary desktop:text-body ${SHADOW} motion-reduce:!translate-y-0 motion-reduce:!scale-100`}
              style={{
                opacity: shown ? 1 : 0,
                translate: shown ? "0 0" : "0 -10px",
                scale: shown ? "1" : "0.92",
                transition: `opacity 240ms ${EASE_OUT_CSS}, translate 320ms ${EASE_OUT_CSS}, scale 320ms ${EASE_OUT_CSS}`,
              }}
            >
              {shown && (
                <>
                  <span aria-hidden className="size-2 shrink-0 rounded-full bg-pistachio" />
                  {toast}
                  <span>{value}</span>
                </>
              )}
            </div>
          </div>,
          host,
        )}
    </>
  );
}
