import { Suspense } from "react";
import type { Metadata } from "next";
import { getAbout, getProjects } from "@/sanity/lib/data";
import { getSiteCopy } from "@/lib/siteCopy";
import CarouselWheelLab from "@/components/lab/carousel-wheel/CarouselWheelLab";
import type { WheelMode } from "@/components/home/CarouselHome";

// Prototype route. Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Carousel wheel",
  robots: { index: false, follow: false },
};

type Params = Promise<{ wheel?: string }>;

export default function CarouselWheelLabPage({ searchParams }: { searchParams: Params }) {
  return (
    <Suspense fallback={null}>
      <Lab searchParams={searchParams} />
    </Suspense>
  );
}

const MODES: WheelMode[] = ["raw", "lenis", "eased"];

async function Lab({ searchParams }: { searchParams: Params }) {
  const [{ wheel }, projects, about, copy] = await Promise.all([
    searchParams,
    getProjects(),
    getAbout().catch(() => null),
    getSiteCopy(),
  ]);
  const initial = MODES.find((m) => m === wheel) ?? "raw";
  return (
    <CarouselWheelLab projects={projects} contact={about} intro={copy.intro} initial={initial} />
  );
}
