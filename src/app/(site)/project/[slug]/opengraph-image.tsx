import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { PROJECT_SLUGS_QUERY } from "@/sanity/lib/queries";
import { getProject, isKnownSlug } from "@/sanity/lib/data";
import { cropImageUrl } from "@/sanity/lib/image";
import { OG_ROOT_STYLE, OG_SIZE, OgNamePill, ogResponse } from "@/lib/og";

export const alt = "Ali Reza Mohammad Poor — Project";
export const size = OG_SIZE;
export const contentType = "image/png";

const COVER_W = 1008; // the card's 630 px height at 16:10

// Drawn at build for every published slug, like the page: an image route
// does not inherit the page's params, and without its own it runs Satori
// on every crawler or link-preview request.
export async function generateStaticParams() {
  return client.fetch(PROJECT_SLUGS_QUERY);
}

export default async function ProjectOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await isKnownSlug("project", slug, "published"))) notFound();
  // The page's own cached, tagged fetcher: no uncached round trip per share.
  const project = await getProject(slug);

  const title = project?.title ?? "Project";
  // The home cover's still (a clip's poster, else the image), else slide one's.
  const first = project?.gallery?.[0] as
    | { poster?: { asset?: unknown }; image?: { asset?: unknown } }
    | undefined;
  const still = [
    project?.coverMedia?.poster,
    project?.coverMedia?.image,
    first?.poster,
    first?.image,
  ].find((img) => img?.asset);
  // Whole, at the cover's own 16:10 and the card's full height, centred on
  // the site's ground: a crop to the card's wider ratio cut the headline off
  // text-led covers. Served as a JPEG (Satori decodes no WebP or AVIF).
  const cover = still
    ? cropImageUrl(
        still as Parameters<typeof cropImageUrl>[0],
        COVER_W * 2,
        OG_SIZE.height * 2,
        "jpg",
      )
    : null;

  return ogResponse(
    <div style={OG_ROOT_STYLE}>
      {cover && (
        <img
          src={cover}
          alt=""
          width={COVER_W}
          height={OG_SIZE.height}
          style={{ position: "absolute", top: 0, left: (OG_SIZE.width - COVER_W) / 2 }}
        />
      )}
      <OgNamePill title={title} />
    </div>,
    "project",
  );
}
