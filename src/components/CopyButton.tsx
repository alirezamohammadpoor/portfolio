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
/**
 * Copies `value` and shows the toast. Returns the copy function and the
 * toast's portal, so a button (CopyButton) or a link (CopyThenOpenLink)
 * can share the same feedback.
 */
function useCopyToast(value: string, toast: string) {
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

  const copy = () => {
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

  const portal =
    host &&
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
              {/* One run of text with a colon, so the value sits a word
                  space after the message, not a flex gap away. */}
              <span>
                {toast}: {value}
              </span>
            </>
          )}
        </div>
      </div>,
      host,
    );

  return { copy, portal };
}

export default function CopyButton({
  value,
  label,
  toast = "Copied",
  className = DEFAULT_CLASS,
}: CopyButtonProps) {
  const { copy, portal } = useCopyToast(value, toast);

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`${label} (${value})`}
        className={`border-0 bg-transparent p-0 ${className}`}
      >
        {/* data-animate: useInlineAnimation's SplitText entrance on /about.
            The text never changes, so its split DOM stays valid. */}
        <span data-animate>{label}</span>
      </button>
      {portal}
    </>
  );
}

/** Long enough to read the toast; short enough that every browser still
 *  counts the new tab as the visitor's own click (Safari allows about 1 s). */
const OPEN_AFTER_MS = 900;

/**
 * A link to a password-protected site (Ali, 12-07): the click copies the
 * password, shows the toast, then opens the site in a new tab. Cmd, Ctrl,
 * Shift or middle click keep the browser's own behaviour, and without JS
 * it is a plain link.
 */
export function CopyThenOpenLink({
  href,
  value,
  toast,
  className,
  children,
}: {
  href: string;
  value: string;
  toast: string;
  className?: string;
  children: React.ReactNode;
}) {
  const { copy, portal } = useCopyToast(value, toast);

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    copy();
    setTimeout(() => {
      // No "noopener" feature: with it window.open always returns null, so a
      // blocked popup could not be told apart. Cut the opener by hand.
      const w = window.open(href, "_blank");
      if (w) w.opener = null;
      else window.location.assign(href);
    }, OPEN_AFTER_MS);
  };

  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={handleClick}
        className={className}
      >
        {children}
      </a>
      {portal}
    </>
  );
}
