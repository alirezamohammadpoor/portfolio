"use client";

import { useEffect, useState } from "react";

const CDN = "https://cdn.sanity.io/files/v3d28bxo/production/";

/**
 * Each scene as it was uploaded over time. The 4:3 files are drawn at the
 * same card width as the 16:10 ones and cropped at the bottom, which is what
 * the flush re-cut did, so the type is the same size it would be on the page.
 */
const SCENES = [
  {
    id: "zone2",
    name: "Zone 2 · Menu to listing",
    versions: [
      {
        id: "apr",
        name: "April",
        file: "4a8aaed0f2dd3be269a1b05d1bbf0430d60f0370",
        note: "2880 × 2160, 33 Mbit/s, 1440 wide window",
      },
      {
        id: "oct",
        name: "October",
        file: "66b6a2a78653fc23c835ad2973412f58a5129d5d",
        note: "2560 × 1920, 2.9 Mbit/s, 1280 wide window",
      },
      {
        id: "live",
        name: "Live now",
        file: "d73e043cb7b7ecdb6f4bbe93a45e7d298c2ac2bf",
        note: "1920 × 1200, 1.1 Mbit/s, the October clip cropped and shrunk",
      },
    ],
  },
  {
    id: "sania",
    name: "Sania · Menu to listing",
    versions: [
      {
        id: "apr",
        name: "April",
        file: "f5ebb544fe95cd7b508eca8e778b970ab66103d8",
        note: "2880 × 2160, 24 Mbit/s, 1440 wide window",
      },
      {
        id: "oct",
        name: "October",
        file: "fb1d7a14693caa5c75ca26f154d71482dd0cf0ed",
        note: "2560 × 1920, 2.5 Mbit/s, 1280 wide window",
      },
      {
        id: "nov",
        name: "November",
        file: "5e121b28bf8524c6a821b342d37cd4cb54237470",
        note: "1920 × 1200, 1.3 Mbit/s, the October clip cropped and shrunk",
      },
      {
        id: "live",
        name: "Live now (menu)",
        file: "a4f2f5ac93ad485f3538a0a720983e07232c7e3e",
        note: "1920 × 1200, 1.0 Mbit/s, new recording at 1440 wide",
      },
    ],
  },
  {
    id: "pnf",
    name: "Paul & Friends · Menus",
    versions: [
      {
        id: "oct",
        name: "October",
        file: "f0c7e18f30b46ec7380be9c864f3e2057f838daa",
        note: "2560 × 1920, 3.5 Mbit/s, 1280 wide window",
      },
      {
        id: "nov",
        name: "November",
        file: "36a55c4aed7a12d20009f8b0d7c590ff15fae070",
        note: "1920 × 1200, 1.7 Mbit/s, the October clip cropped and shrunk",
      },
      {
        id: "live",
        name: "Live now",
        file: "20d1e85711e2a438a3ff33cb4a126e120012b971",
        note: "1920 × 1200, 0.35 Mbit/s, new recording at 1440 wide",
      },
    ],
  },
] as const;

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

export default function OldClipsLab() {
  const [sceneId, setSceneId] = useState<string>("zone2");
  const scene = SCENES.find((s) => s.id === sceneId)!;
  const [versionId, setVersionId] = useState<string>("oct");
  const version = scene.versions.find((v) => v.id === versionId) ?? scene.versions[0];
  const card = useCard();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const list = scene.versions.map((v) => v.id as string);
      const i = list.indexOf(version.id) + (e.key === "ArrowRight" ? 1 : -1);
      if (i >= 0 && i < list.length) setVersionId(list[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [scene, version.id]);

  return (
    <main className="flex min-h-svh flex-col items-center px-[var(--grid-margin)] pt-[calc(var(--header-height)+16px)] pb-6 text-primary">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            className={pill(sceneId === s.id)}
            onClick={() => setSceneId(s.id)}
          >
            {s.name}
          </button>
        ))}
      </div>

      <div
        className="mt-5 overflow-hidden rounded-lg bg-black/[0.04]"
        style={{ width: card.w || undefined, height: card.h || undefined }}
      >
        {card.w > 0 &&
          scene.versions.map((v) => (
            <video
              key={`${scene.id}-${v.id}`}
              src={`${CDN}${v.file}.mp4`}
              muted
              loop
              playsInline
              autoPlay
              preload="auto"
              className={`h-full w-full object-cover object-top ${v.id === version.id ? "block" : "hidden"}`}
            />
          ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {scene.versions.map((v) => (
          <button
            key={v.id}
            type="button"
            className={pill(version.id === v.id)}
            onClick={() => setVersionId(v.id)}
          >
            {v.name}
          </button>
        ))}
      </div>
      <p className="mt-2 text-center text-[0.8125rem] leading-5 text-sub">
        {version.note} · ← → to switch
      </p>
    </main>
  );
}
