"use client";

import { useEffect, useState } from "react";

/**
 * Prototype (Ali, 12-07): uppercase labels, the way Aino sets its small
 * labels. `?case=` on any page shows this picker and sets html[data-case];
 * the styles live in globals.css under "Uppercase prototype". Remove before
 * the PR, keeping only the pick.
 */
const LOOKS = [
  ["today", "Today"],
  ["eyebrow", "Eyebrow"],
  ["header", "Eyebrow + header"],
  ["all", "+ links"],
] as const;

type Look = (typeof LOOKS)[number][0];

export default function CasePicker() {
  const [look, setLook] = useState<Look | null>(null);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get("case");
    if (q === null) return;
    const found = LOOKS.find(([k]) => k === q)?.[0] ?? "eyebrow";
    // Reads the URL once on mount; the server render has no search params.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLook(found);
  }, []);

  useEffect(() => {
    if (!look) return;
    const html = document.documentElement;
    if (look === "today") delete html.dataset.case;
    else html.dataset.case = look;
    const url = new URL(window.location.href);
    url.searchParams.set("case", look);
    window.history.replaceState(window.history.state, "", url);
  }, [look]);

  if (!look) return null;
  return (
    <div className="frost-strong fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 gap-1 rounded-full p-1 text-sub shadow-lg">
      {LOOKS.map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => setLook(k)}
          className={`rounded-full px-3 py-1.5 whitespace-nowrap ${look === k ? "bg-primary text-white" : "text-primary"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
