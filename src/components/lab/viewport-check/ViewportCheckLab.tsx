"use client";

import { useEffect, useState } from "react";

/**
 * Stills of each shop captured at four window widths (deviceScaleFactor 2),
 * drawn in a card sized like layout B on the project page: height is the
 * window minus the header and 220 px, capped at 760, width is 16:10 of that.
 * Arrow keys step the width so the type size can be compared in place.
 */
const SITES = [
  {
    id: "zone2",
    name: "Zone 2",
    note: "Desktop layout from 1280. At 1200 and below it switches to its menu layout.",
  },
  { id: "sania", name: "Sania D'mina", note: "Keeps its desktop layout at every width tested." },
  {
    id: "pnf",
    name: "Paul & Friends",
    note: "Keeps its desktop layout. The listing drops from 4 to 3 columns at 1152.",
  },
] as const;

const PAGES = [
  ["home", "Home"],
  ["plp", "Listing"],
  ["pdp", "Product"],
] as const;

const WIDTHS = [1440, 1280, 1200, 1152] as const;

function useCard() {
  const [card, setCard] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const measure = () => {
      const root = getComputedStyle(document.documentElement);
      const header = parseFloat(root.getPropertyValue("--header-height")) || 64;
      const margin = parseFloat(root.getPropertyValue("--grid-margin")) || 24;
      let h = Math.min(760, window.innerHeight - header - 220);
      let w = h * 1.6;
      const maxW = window.innerWidth - 2 * margin;
      if (w > maxW) {
        w = maxW;
        h = w / 1.6;
      }
      setCard({ w: 2 * Math.floor(w / 2), h: 2 * Math.floor(h / 2) });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  return card;
}

const pill = (on: boolean) =>
  `rounded-full px-3 py-1 text-[0.8125rem] leading-5 transition-colors duration-150 ${on ? "bg-primary text-white" : "bg-black/[0.05] text-primary"}`;

export default function ViewportCheckLab() {
  const [site, setSite] = useState<(typeof SITES)[number]["id"]>("pnf");
  const [page, setPage] = useState<(typeof PAGES)[number][0]>("pdp");
  const [width, setWidth] = useState<(typeof WIDTHS)[number]>(1440);
  const card = useCard();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const i = WIDTHS.indexOf(width) + (e.key === "ArrowRight" ? 1 : -1);
      if (i >= 0 && i < WIDTHS.length) setWidth(WIDTHS[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [width]);

  const current = SITES.find((s) => s.id === site)!;
  const shown = card.w ? Math.round((card.w / width) * 100) : 0;

  return (
    <main className="flex min-h-svh flex-col items-center px-[var(--grid-margin)] pt-[calc(var(--header-height)+16px)] pb-6 text-primary">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SITES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={pill(site === s.id)}
            onClick={() => setSite(s.id)}
          >
            {s.name}
          </button>
        ))}
        <span className="mx-2 h-4 w-px bg-black/10" />
        {PAGES.map(([id, name]) => (
          <button key={id} type="button" className={pill(page === id)} onClick={() => setPage(id)}>
            {name}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-[0.8125rem] leading-5 text-sub">{current.note}</p>

      <div
        className="mt-5 overflow-hidden rounded-lg bg-black/[0.04]"
        style={{ width: card.w || undefined, height: card.h || undefined }}
      >
        {card.w > 0 && (
          // Plain img on purpose: the still is drawn by the browser's own
          // downscale, the same way the video is, with no image optimiser.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={`${site}-${page}-${width}`}
            src={`/lab/viewport-check/${site}-${page}-${width}.webp`}
            alt={`${current.name}, ${page}, recorded ${width} wide`}
            width={card.w}
            height={card.h}
            className="block h-full w-full object-contain object-top"
          />
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {WIDTHS.map((w) => (
          <button key={w} type="button" className={pill(width === w)} onClick={() => setWidth(w)}>
            Recorded {w}
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-[0.8125rem] leading-5 text-sub">
        Card {card.w} px wide · site shown at {shown}% · ← → to switch
      </p>
    </main>
  );
}
