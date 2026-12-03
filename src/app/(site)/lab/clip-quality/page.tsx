import type { Metadata } from "next";
import { fileUrl } from "@/sanity/lib/image";
import ClipQualityLab from "@/components/lab/clip-quality/ClipQualityLab";

// Laptop clip quality (Ali, 12-03): one PNF clip (listing, P3) in four encodes
// at the gallery card's size, to see which reads cleanly. Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Clip quality",
  robots: { index: false, follow: false },
};

const CLIPS = [
  {
    id: "live",
    name: "Live today",
    note: "1920 × 1200, about 0.5 Mbit/s",
    ref: "file-06d88f59e3f48e45c109b750122764ede582edf0-mp4",
  },
  {
    id: "1920-hq",
    name: "1920, high bitrate",
    note: "1920 × 1200, about 2.8 Mbit/s",
    ref: "file-ce50244bad1a34a379474fd2bc402661eecf936c-mp4",
  },
  {
    id: "2560",
    name: "2560 (the one we took down)",
    note: "2560 × 1600, about 1.5 Mbit/s",
    ref: "file-361d34e14073928df8ce311ee00fbd3c152b3ff8-mp4",
  },
  {
    id: "2880",
    name: "Full master size",
    note: "2880 × 1800, about 5.3 Mbit/s",
    ref: "file-0a7fdf81a15f8e1367eb3bde967e769e8b7f5421-mp4",
  },
];

export default function ClipQualityLabPage() {
  return <ClipQualityLab clips={CLIPS.map(({ ref, ...c }) => ({ ...c, src: fileUrl(ref) }))} />;
}
