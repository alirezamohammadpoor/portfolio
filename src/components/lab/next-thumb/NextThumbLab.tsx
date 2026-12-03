"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { setBarProject } from "@/lib/barProject";
import { thumbSrc } from "@/components/project/GalleryProgress";
import { NEXT_THUMBS, setNextThumb, useNextThumb, type NextThumb } from "@/lib/nextThumb";

export type Pair = {
  from: string;
  slug: string;
  next: string;
  nextSlug: string;
  /** The next project's first card (thumbSrc runs on the client). */
  first: Parameters<typeof thumbSrc>[0];
};

const HOLD_MS = 1500;
const chip = (on: boolean) =>
  `cursor-pointer rounded-full px-3 py-1.5 transition-colors duration-150 ${on ? "bg-primary text-white" : "bg-tertiary text-primary"}`;

/**
 * The real Pebble, given a project row whose next project's cover is
 * centred, so each frame can be seen as it sits there. "Open" replays the
 * row opening, "Hold" the arrow's fill, and the link tries the picked frame
 * on the project page itself (scroll to its last card).
 */
export default function NextThumbLab({ pairs }: { pairs: Pair[] }) {
  const router = useRouter();
  const v = useNextThumb();
  const [pi, setPi] = useState(() =>
    Math.max(
      0,
      pairs.findIndex((p) => p.slug === "zone-2"),
    ),
  );
  const [shown, setShown] = useState(true);
  const [holding, setHolding] = useState(false);
  const pair = pairs[pi];

  useEffect(() => {
    const v = new URLSearchParams(location.search).get("v");
    if (v && v in NEXT_THUMBS) setNextThumb(v as NextThumb);
  }, []);

  useEffect(() => {
    if (!pair) return;
    const noop = () => {};
    setBarProject({
      title: pair.from,
      label: null,
      replay: null,
      detailsOpen: false,
      toggleDetails: noop,
      closeDetails: noop,
      details: null,
      next: shown
        ? {
            title: pair.next,
            cover: thumbSrc(pair.first),
            holding,
            holdMs: HOLD_MS,
            go: () => router.push(`/project/${pair.nextSlug}`),
          }
        : null,
    });
  }, [pair, shown, holding, router]);

  useEffect(() => () => setBarProject(null), []);

  const replayOpen = () => {
    setHolding(false);
    setShown(false);
    setTimeout(() => setShown(true), 450);
  };
  const replayHold = () => {
    setHolding(false);
    requestAnimationFrame(() => requestAnimationFrame(() => setHolding(true)));
  };

  return (
    <main className="flex min-h-dvh flex-col items-center justify-end gap-6 px-margin pt-48 pb-10 text-[0.9375rem]">
      <p className="max-w-[30rem] text-center text-secondary">{NEXT_THUMBS[v].note}</p>
      <div className="flex flex-wrap justify-center gap-1.5">
        {(Object.keys(NEXT_THUMBS) as NextThumb[]).map((k) => (
          <button key={k} type="button" onClick={() => setNextThumb(k)} className={chip(k === v)}>
            {NEXT_THUMBS[k].name}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-1.5">
        <button type="button" onClick={replayOpen} className={chip(false)}>
          Open
        </button>
        <button type="button" onClick={replayHold} className={chip(false)}>
          Hold
        </button>
      </div>
      <div className="flex max-w-[36rem] flex-wrap justify-center gap-1.5">
        {pairs.map((p, i) => (
          <button key={p.slug} type="button" onClick={() => setPi(i)} className={chip(i === pi)}>
            {p.next}
          </button>
        ))}
      </div>
      {pair && (
        <Link
          href={`/project/${pair.slug}`}
          className="text-secondary underline underline-offset-4"
        >
          Try it on {pair.from}, at its last card
        </Link>
      )}
    </main>
  );
}
