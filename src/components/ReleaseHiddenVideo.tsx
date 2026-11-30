"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/**
 * Unloads every <video> under it while Next keeps the page mounted hidden
 * (Activity), and loads them back when the page shows again.
 *
 * A paused element still holds its decoder and frame buffers, and
 * `display: none` frees nothing: swiping through four projects left 11
 * decoded clips on pages nobody could see and took Safari's media process
 * from 83 to 499 MB, enough to stall a phone (11-29). Removing `src` and
 * calling load() is what lets WebKit drop them.
 *
 * Layout effects: on a hide this runs while the elements are still here,
 * and on a show it puts `src` back before the pages' own play effects
 * (passive) run. A clip the transition carried away to the next page is
 * no longer under this root, so it is left alone.
 */
export default function ReleaseHiddenVideo({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll("video").forEach(restore);
    return () => root.querySelectorAll("video").forEach(release);
  }, []);
  return (
    <div ref={rootRef} className="contents">
      {children}
    </div>
  );
}

function release(video: HTMLVideoElement) {
  const src = video.getAttribute("src");
  if (!src) return;
  video.pause();
  video.dataset.releasedSrc = src;
  video.dataset.releasedTime = String(video.currentTime);
  video.removeAttribute("src");
  video.load();
}

function restore(video: HTMLVideoElement) {
  const src = video.dataset.releasedSrc;
  if (!src) return;
  const t = Number(video.dataset.releasedTime) || 0;
  delete video.dataset.releasedSrc;
  delete video.dataset.releasedTime;
  if (t > 0) {
    video.addEventListener(
      "loadedmetadata",
      () => {
        if (t < video.duration - 0.25) video.currentTime = t;
      },
      { once: true },
    );
  }
  video.setAttribute("src", src);
  video.load();
}
