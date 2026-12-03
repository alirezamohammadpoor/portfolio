"use client";

import { useState } from "react";

type Clip = { id: string; name: string; note: string; src: string };

// Same box as a laptop gallery card today: 8 of the 12 columns, capped by the
// height the stage leaves (viewport less header and about 200 px).
const CARD_TODAY =
  "min(calc((100vw - 2 * var(--grid-margin) - 11 * var(--grid-gutter)) / 12 * 8 + 7 * var(--grid-gutter)), calc((100svh - var(--header-height) - 200px) * 1.6))";

// A bigger card: the whole site at about 80 % of its size (1152 px of a
// 1440 recording), capped by the viewport so it stays on screen.
const CARD_BIG =
  "min(1152px, calc(100vw - 2 * var(--grid-margin)), calc((100svh - var(--header-height) - 140px) * 1.6))";

export default function ClipQualityLab({ clips }: { clips: Clip[] }) {
  const [active, setActive] = useState(clips[0].id);
  const [big, setBig] = useState(false);
  const clip = clips.find((c) => c.id === active) ?? clips[0];
  return (
    <main className="flex min-h-svh flex-col items-center gap-6 pt-[calc(var(--header-height)+40px)] pb-16 text-primary">
      <div className="flex gap-2">
        {[false, true].map((b) => (
          <button
            key={String(b)}
            type="button"
            onClick={() => setBig(b)}
            className={`rounded-full border px-4 py-2 text-[0.875rem] leading-5 transition-colors duration-150 ${big === b ? "border-primary" : "border-black/10"}`}
          >
            {b ? "Bigger card" : "Card today"}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2 px-[var(--grid-margin)]">
        {clips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActive(c.id)}
            className={`rounded-full border px-4 py-2 text-left text-[0.875rem] leading-5 transition-colors duration-150 ${active === c.id ? "border-primary" : "border-black/10"}`}
          >
            {c.name}
            <span className="block text-[0.75rem] text-sub">{c.note}</span>
          </button>
        ))}
      </div>
      <video
        key={clip.id}
        src={clip.src}
        autoPlay
        muted
        loop
        playsInline
        className="aspect-[16/10] rounded-[4px] bg-black/[0.04] object-cover"
        style={{ width: big ? CARD_BIG : CARD_TODAY }}
      />
    </main>
  );
}
