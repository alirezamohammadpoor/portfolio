"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EASE_OUT_CSS } from "@/lib/motion";

const SHADOW =
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-6px_rgb(0_0_0/0.14),0_28px_56px_-12px_rgb(0_0_0/0.16)]";

/** Which copy feedback the real bar tries, from ?copy= (lab only, 12-07). */
export function useCopyLook(): string | null {
  const [look, setLook] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the URL
    setLook(new URLSearchParams(location.search).get("copy"));
  }, []);
  return look;
}

/**
 * The Pebble toast in the real bar (?copy=toast): a small frost capsule in
 * the bar's own shadow drops just under the capsule and says Email copied,
 * then folds back up. Placed from the bar's box at click time, so it sits
 * under the panel wherever the bar is.
 */
export default function BarToastCopy({
  value,
  label,
  className,
}: {
  value: string;
  label: string;
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  const [top, setTop] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const onClick = () => {
    try {
      navigator.clipboard?.writeText(value).catch(() => {});
    } catch {}
    const bar = document.querySelector<HTMLElement>("[data-site-bar]");
    setTop((bar?.getBoundingClientRect().bottom ?? 80) + 12);
    setShown(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown(false), 1800);
  };

  return (
    <>
      <button type="button" onClick={onClick} className={className}>
        {label}
      </button>
      {typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            className="pointer-events-none fixed left-1/2 z-50 -translate-x-1/2"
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
                  Email copied<span className="text-secondary">{value}</span>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
