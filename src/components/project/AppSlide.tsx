"use client";

/**
 * A live app in the gallery (Sanity `galleryApp`, first on Maurten: the app in
 * a phone with an Apple Watch beside it that follows the phone).
 *
 * Laptop: the app's own page (`url`, drawn for a 16:10 box) in the card. It
 * mounts when the card is centred or next to it, and takes the pointer only
 * while centred, so a side card stays a plain card.
 *
 * Phone (Ali 12-08): a phone and a Watch don't fit a card on a phone, so the
 * card loops the fallback clip with a "Try the app" button. The button opens
 * the app full screen over the page (`appUrl`, else the url's site root) with
 * a close button; Esc and the phone's back gesture close it too.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import InlineClip from "@/components/project/InlineClip";

export default function AppSlide({
  url,
  appUrl,
  clip,
  poster,
  title,
  isDesktop,
  near,
  centred,
}: {
  url: string;
  appUrl?: string | null;
  clip?: string;
  poster?: string;
  title: string;
  isDesktop: boolean;
  /** The centred card or one next to it: the app may load. */
  near: boolean;
  centred: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  if (isDesktop) {
    return (
      <div className="absolute inset-0 bg-black">
        {poster && !loaded && (
          <Image src={poster} alt="" fill unoptimized className="object-cover" sizes="80vw" />
        )}
        {near && (
          <iframe
            src={url}
            title={`${title}, live app`}
            loading="lazy"
            allow="fullscreen"
            onLoad={() => setLoaded(true)}
            className="absolute inset-0 h-full w-full border-0 transition-opacity duration-300"
            style={{ opacity: loaded ? 1 : 0, pointerEvents: centred ? "auto" : "none" }}
          />
        )}
      </div>
    );
  }
  return (
    <PhoneCard
      url={appUrl || siteRoot(url)}
      clip={clip}
      poster={poster}
      title={title}
      centred={centred}
    />
  );
}

function siteRoot(url: string) {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

function PhoneCard({
  url,
  clip,
  poster,
  title,
  centred,
}: {
  url: string;
  clip?: string;
  poster?: string;
  title: string;
  centred: boolean;
}) {
  const [open, setOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => {
    // Opened with a history entry: going back closes it, and the entry is used up.
    if (history.state?.appSlide) history.back();
    else setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    history.pushState({ ...(history.state ?? {}), appSlide: true }, "");
    const onPop = () => setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("popstate", onPop);
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const overflow = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus();
    const trigger = triggerRef.current;
    return () => {
      window.removeEventListener("popstate", onPop);
      window.removeEventListener("keydown", onKey);
      html.style.overflow = overflow;
      trigger?.focus({ preventScroll: true });
    };
  }, [open, close]);

  return (
    <div className="absolute inset-0 bg-black">
      {clip ? (
        <InlineClip
          src={clip}
          poster={poster}
          label={title}
          active={centred}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : poster ? (
        <Image src={poster} alt="" fill unoptimized className="object-cover" sizes="100vw" />
      ) : null}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="absolute bottom-3 left-1/2 inline-flex h-10 -translate-x-1/2 cursor-pointer items-center rounded-full bg-white px-5 text-sub text-black shadow-[0_4px_16px_rgba(0,0,0,0.25)] transition-[scale] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
      >
        Try the app
      </button>
      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${title}, live app`}
            className="fixed inset-0 z-[1000] flex flex-col bg-black"
            style={{ animation: "app-slide-in 280ms cubic-bezier(0.32,0.72,0,1) both" }}
          >
            <style>{`@keyframes app-slide-in{from{transform:translateY(100%)}to{transform:none}}@media (prefers-reduced-motion: reduce){[aria-label$="live app"]{animation:none!important}}`}</style>
            {/* A bar of its own above the app, so Close never sits on the app's header. */}
            <div
              className="flex items-end justify-between px-4 pb-2 text-sub text-white"
              style={{ paddingTop: "max(0.75rem, env(safe-area-inset-top))" }}
            >
              <span className="text-white/60">{title}</span>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Close the app"
                className="-mr-2 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3 text-white transition-[scale] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
              >
                Close{" "}
                <span aria-hidden className="text-[18px] leading-none">
                  ×
                </span>
              </button>
            </div>
            <iframe
              src={url}
              title={`${title}, live app`}
              className="block w-full flex-1 border-0"
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
