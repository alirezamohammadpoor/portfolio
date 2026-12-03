"use client";

import { useState } from "react";

const CDN = "https://cdn.sanity.io/files/v3d28bxo/production/";

type Version = { id: string; name: string; src: string; note: string };

const live = (file: string, kb: number): Version => ({
  id: "live",
  name: "Live now",
  src: `${CDN}${file}.mp4`,
  note: `${kb} KB, status bar baked in`,
});
const hq = (name: string, kb: number): Version => ({
  id: "hq",
  name: "Higher quality",
  src: `/lab/phone-quality/${name}-crf18.mp4`,
  note: `${kb} KB, same recording, no status bar`,
});

const CLIPS: { id: string; name: string; versions: Version[] }[] = [
  {
    id: "pnf-menu",
    name: "Paul & Friends · Menu",
    versions: [
      live("b03366ae9529e4727aec8703fd62a6625c3f1a76", 316),
      hq("paul-and-friends-P7", 1065),
    ],
  },
  {
    id: "pnf-pdp",
    name: "Paul & Friends · Product",
    versions: [
      live("b47d297c48b5f6661f9e20fe8ef68b3768adb39d", 252),
      hq("paul-and-friends-P8", 1039),
    ],
  },
  {
    id: "sania-menu",
    name: "Sania · Menu",
    versions: [
      live("29273bf7716d5810695919d2a363e4c662e5291d", 236),
      hq("sania-d-mina-C3b", 754),
      {
        id: "card",
        name: "Card test",
        src: "/lab/phone-quality/sania-d-mina-C3b-card.mp4",
        note: "549 KB, re-recorded narrower in a white card, like Stronger",
      },
    ],
  },
  {
    id: "sania-pdp",
    name: "Sania · Product",
    versions: [live("dc161194286afd881f2929f761373d3987176753", 295), hq("sania-d-mina-C3c", 742)],
  },
  {
    id: "zone2-menu",
    name: "Zone 2 · Menu",
    versions: [
      live("7bea4f4802cb78f26af2fcfea0aca930f868929c", 421),
      hq("zone-2-06-mobile-menu-plp", 1480),
    ],
  },
];

const pill = (on: boolean) =>
  `rounded-full px-3 py-1 text-[0.8125rem] leading-5 transition-colors duration-150 ${on ? "bg-primary text-white" : "bg-black/[0.05] text-primary"}`;

export default function PhoneQualityLab() {
  const [clipId, setClipId] = useState(CLIPS[0].id);
  const [versionId, setVersionId] = useState("live");
  const [laptop, setLaptop] = useState(false);
  const clip = CLIPS.find((c) => c.id === clipId)!;
  const version = clip.versions.find((v) => v.id === versionId) ?? clip.versions[0];

  return (
    <main className="flex min-h-svh flex-col items-center px-4 pt-[calc(var(--header-height)+16px)] pb-10 text-primary">
      <div className="flex max-w-[720px] flex-wrap items-center justify-center gap-2">
        {CLIPS.map((c) => (
          <button
            key={c.id}
            type="button"
            className={pill(clipId === c.id)}
            onClick={() => setClipId(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {clip.versions.map((v) => (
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
      <p className="mt-2 text-center text-[0.8125rem] leading-5 text-sub">{version.note}</p>

      <div
        className="mt-4 overflow-hidden rounded-[18px] bg-black/[0.04]"
        style={
          laptop
            ? { width: 179, aspectRatio: "804 / 1748" }
            : {
                width: "min(100%, 402px, calc((100svh - var(--header-height) - 200px) * 0.46))",
                aspectRatio: "804 / 1748",
              }
        }
      >
        {clip.versions.map((v) => (
          <video
            key={`${clip.id}-${v.id}`}
            src={v.src}
            muted
            loop
            playsInline
            autoPlay
            preload="auto"
            className={`h-full w-full object-cover object-top ${v.id === version.id ? "block" : "hidden"}`}
          />
        ))}
      </div>

      <button type="button" className={`mt-4 ${pill(laptop)}`} onClick={() => setLaptop((l) => !l)}>
        {laptop ? "Laptop card size (179 px)" : "Phone size"}
      </button>
    </main>
  );
}
