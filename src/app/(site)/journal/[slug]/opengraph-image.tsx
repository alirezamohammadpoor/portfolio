import { notFound } from "next/navigation";
import { client } from "@/sanity/lib/client";
import { JOURNAL_POST_SLUGS_QUERY } from "@/sanity/lib/queries";
import { getJournalPost, isKnownSlug } from "@/sanity/lib/data";
import { cropImageUrl } from "@/sanity/lib/image";
import { OG_ROOT_STYLE, OG_SIZE, OgNamePill, ogResponse } from "@/lib/og";

export const alt = "Ali Reza Mohammad Poor — Journal";
export const size = OG_SIZE;
export const contentType = "image/png";

// Drawn at build for every published slug, like the page: an image route
// does not inherit the page's params, and without its own it runs Satori
// on every crawler or link-preview request.
export async function generateStaticParams() {
  return client.fetch(JOURNAL_POST_SLUGS_QUERY);
}

export default async function JournalOgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await isKnownSlug("journalPost", slug, "published"))) notFound();
  // The page's own cached, tagged fetcher: no uncached round trip per share.
  const post = await getJournalPost(slug);

  const title = post?.title ?? "Journal";
  // Like a project's card: the post's cover full bleed, cut around its
  // hotspot and served as a JPEG (Satori decodes no WebP or AVIF). A post
  // without one sets its title large instead.
  const cover = post?.coverImage?.asset
    ? cropImageUrl(post.coverImage, OG_SIZE.width, OG_SIZE.height, "jpg")
    : null;

  return ogResponse(
    <div style={OG_ROOT_STYLE}>
      {cover ? (
        <img
          src={cover}
          alt=""
          width={OG_SIZE.width}
          height={OG_SIZE.height}
          style={{ position: "absolute", top: 0, left: 0, objectFit: "cover" }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: 56,
            top: 112,
            width: 1000,
            fontSize: 64,
            lineHeight: 1.08,
            letterSpacing: "-0.03em",
            display: "block",
            lineClamp: 3,
          }}
        >
          {title}
        </div>
      )}
      <OgNamePill title={title} />
    </div>,
    "journal",
  );
}
