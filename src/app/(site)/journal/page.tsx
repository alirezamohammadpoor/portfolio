import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { getJournalPage, getJournalPosts } from "@/sanity/lib/data";
import JournalContent from "@/components/journal/JournalContent";
import { OPEN_GRAPH_BASE, SITE_OG_IMAGE } from "@/lib/site";
import { getJournalDescription } from "@/lib/siteCopy";

export async function generateMetadata(): Promise<Metadata> {
  const description = await getJournalDescription();
  return {
    title: "Journal",
    description,
    alternates: { canonical: "/journal" },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "website",
      url: "/journal",
      title: "Journal",
      description,
      images: [SITE_OG_IMAGE],
    },
  };
}

export default async function JournalPage() {
  const { isEnabled: isDraft } = await draftMode();
  const perspective = isDraft ? "drafts" : "published";
  const [posts, page] = await Promise.all([getJournalPosts(perspective), getJournalPage(perspective)]);

  return <JournalContent posts={posts} description={page?.description} />;
}
