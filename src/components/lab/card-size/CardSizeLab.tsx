"use client";

import Link from "next/link";
import { useState } from "react";

/**
 * Sets the laptop card variables ProjectStage reads (--desk-reserve,
 * --desk-max-h, --desk-span-step) on <html>, so the real project page opens
 * with that card size. They last until a full reload.
 */
const SIZES = [
  {
    id: "today",
    name: "Today",
    note: "Even column spans only, so a 1470 × 840 window drops to 6 columns.",
    vars: null,
  },
  {
    id: "any-span",
    name: "Any column span",
    note: "Same room for the pill and filmstrip, the card takes every column that fits.",
    vars: { "--desk-span-step": "1" },
  },
  {
    id: "tight",
    name: "Any span, tighter room",
    note: "Also 60 px less room kept: the card runs into the filmstrip, shown for size only.",
    vars: { "--desk-reserve": "140px", "--desk-span-step": "1" },
  },
  {
    id: "tighter-stack",
    name: "B: Tighter stack",
    note: "Caption and filmstrip kept, the gaps around the card closed up; the card takes its natural width.",
    vars: {
      "--desk-reserve": "220px",
      "--desk-span-step": "0",
      "--desk-strip-pb": "80px",
      "--desk-film-pb": "28px",
    },
  },
] as const;

const PROJECTS = [
  ["zone-2", "Zone 2"],
  ["sania-d-mina", "Sania D'mina"],
  ["paul-and-friends", "Paul & Friends"],
  ["stronger", "Stronger"],
  ["tryskills", "TRY Skills"],
  ["try-devops", "TRY Devops"],
] as const;

const KEYS = [
  "--desk-reserve",
  "--desk-max-h",
  "--desk-span-step",
  "--desk-strip-pb",
  "--desk-film-pb",
];

function apply(id: string) {
  const root = document.documentElement.style;
  for (const k of KEYS) root.removeProperty(k);
  const size = SIZES.find((s) => s.id === id);
  if (size?.vars) for (const [k, v] of Object.entries(size.vars)) root.setProperty(k, v);
}

export default function CardSizeLab() {
  const [active, setActive] = useState("today");

  return (
    <main className="mx-auto max-w-[720px] px-[var(--grid-margin)] pt-[calc(var(--header-height)+48px)] pb-24 text-primary">
      <h1 className="text-[1.25rem] leading-7">Laptop card size</h1>
      <p className="mt-2 text-[0.875rem] leading-5 text-sub">
        Pick a size, then open a project. The page is the real one; reload it to go back to
        today&apos;s size.
      </p>
      <div className="mt-8 grid gap-3">
        {SIZES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              apply(s.id);
              setActive(s.id);
            }}
            className={`rounded-2xl border px-4 py-3 text-left transition-colors duration-150 ${active === s.id ? "border-primary" : "border-black/10"}`}
          >
            <span className="block text-[0.9375rem] leading-6">{s.name}</span>
            <span className="block text-[0.8125rem] leading-5 text-sub">{s.note}</span>
          </button>
        ))}
      </div>
      <ul className="mt-10 grid grid-cols-2 gap-2">
        {PROJECTS.map(([slug, title]) => (
          <li key={slug}>
            <Link
              href={`/project/${slug}`}
              className="block rounded-xl bg-black/[0.04] px-4 py-3 text-[0.9375rem] leading-6"
            >
              {title}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
