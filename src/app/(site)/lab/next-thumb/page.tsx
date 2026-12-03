import type { Metadata } from "next";
import { getProject, getProjects } from "@/sanity/lib/data";
import NextThumbLab, { type Pair } from "@/components/lab/next-thumb/NextThumbLab";

// The next project's cover in the Pebble (Ali, 12-03: "it shouldn't be
// rounded like that"). Frame alternatives on the real Pebble. Not linked,
// not indexed; delete once one is picked.
export const metadata: Metadata = {
  title: "Lab — Next project thumb",
  robots: { index: false, follow: false },
};

export default async function NextThumbLabPage() {
  const projects = (await getProjects()) ?? [];
  const pairs: Pair[] = [];
  for (const p of projects) {
    const slug = p.slug?.current;
    if (!slug) continue;
    const next = (await getProject(slug))?.nextProject;
    const first = next?.firstMedia as Pair["first"] | null | undefined;
    if (!next?.slug?.current || !first) continue;
    pairs.push({
      from: p.title ?? slug,
      slug,
      next: next.title ?? "",
      nextSlug: next.slug.current,
      first,
    });
  }
  return <NextThumbLab pairs={pairs} />;
}
