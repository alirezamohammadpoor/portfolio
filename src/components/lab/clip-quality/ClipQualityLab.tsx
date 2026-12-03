"use client";

import { useState } from "react";

type Clip = { id: string; name: string; note: string; src: string };

// Same box as a laptop gallery card today: 8 of the 12 columns, capped by the
// height the stage leaves (viewport less header and about 200 px).
const CARD_W =
  "min(calc((100vw - 2 * var(--grid-margin) - 11 * var(--grid-gutter)) / 12 * 8 + 7 * var(--grid-gutter)), calc((100svh - var(--header-height) - 200px) * 1.6))";

export default function ClipQualityLab({ clips }: { clips: Clip[] }) {
  const [active, setActive] = useState(clips[0].id);
  const clip = clips.find((c) => c.id === active) ?? clips[0];
  return (
    <main className="flex min-h-svh flex-col items-center gap-6 pt-[calc(var(--header-height)+40px)] pb-16 text-primary">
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
        style={{ width: CARD_W }}
      />
    </main>
  );
}
