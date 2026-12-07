"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { PROJECTS_QUERY_RESULT } from "@/sanity/types";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import ReleaseHiddenVideo from "@/components/ReleaseHiddenVideo";
import CarouselHome, { type WheelMode } from "@/components/home/CarouselHome";
import PhoneCarousel from "@/components/home/PhoneCarousel";
import type { Contact } from "@/components/home/ClosingLine";

const noop = () => () => {};

const OPTIONS: { mode: WheelMode; label: string; note: string }[] = [
  { mode: "raw", label: "Today", note: "Each wheel step moves the row at once (live home)." },
  {
    mode: "lenis",
    label: "A · Lenis",
    note: "A Lenis instance of its own eases the wheel (lerp 0.1).",
  },
  {
    mode: "eased",
    label: "B · Eased",
    note: "The row eases the wheel itself, at the rate a flick slows.",
  },
];

/**
 * Lab: the live home row with three ways for the wheel and trackpad to move
 * it, switched in place (buttons, or keys 1 2 3). Laptop only; a phone gets
 * the live phone row, which has no wheel. No Saturn intro here.
 */
export default function CarouselWheelLab({
  projects,
  contact,
  intro,
  initial,
}: {
  projects: PROJECTS_QUERY_RESULT;
  contact?: Contact | null;
  intro: string;
  initial: WheelMode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<WheelMode>(initial);
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const desktop = useIsDesktop();

  useEffect(() => {
    const url = new URL(window.location.href);
    url.searchParams.set("wheel", mode);
    window.history.replaceState(window.history.state, "", url);
  }, [mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const pick = OPTIONS[Number(e.key) - 1];
      if (pick && !e.metaKey && !e.ctrlKey && !e.altKey) setMode(pick.mode);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!mounted) return null;
  if (!desktop) {
    return (
      <ReleaseHiddenVideo>
        <PhoneCarousel projects={projects} contact={contact} intro={intro} rootRef={rootRef} />
      </ReleaseHiddenVideo>
    );
  }

  const note = OPTIONS.find((o) => o.mode === mode)?.note;
  return (
    <ReleaseHiddenVideo>
      <CarouselHome
        projects={projects}
        contact={contact}
        intro={intro}
        rootRef={rootRef}
        wheel={mode}
      />
      <div className="fixed bottom-6 left-6 z-50 flex flex-col items-start gap-2">
        <div
          role="radiogroup"
          aria-label="Wheel behaviour"
          className="flex gap-1 rounded-full bg-black/80 p-1 text-sub text-white backdrop-blur"
        >
          {OPTIONS.map((o, i) => (
            <button
              key={o.mode}
              type="button"
              role="radio"
              aria-checked={mode === o.mode}
              onClick={() => setMode(o.mode)}
              className={`rounded-full px-3 py-1.5 transition-colors ${mode === o.mode ? "bg-white text-black" : "hover:bg-white/15"}`}
            >
              <span className="mr-1.5 opacity-50">{i + 1}</span>
              {o.label}
            </button>
          ))}
        </div>
        <p className="rounded-full bg-black/80 px-3 py-1.5 text-sub text-white/80 backdrop-blur">
          {note}
        </p>
      </div>
    </ReleaseHiddenVideo>
  );
}
