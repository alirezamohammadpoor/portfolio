import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { PortableText, type PortableTextBlock } from "next-sanity";
import { getAbout } from "@/sanity/lib/data";
import AboutContent from "@/components/about/AboutContent";
import { OPEN_GRAPH_BASE, SITE_OG_IMAGE } from "@/lib/site";
import { getSiteCopy } from "@/lib/siteCopy";

export async function generateMetadata(): Promise<Metadata> {
  const { aboutDescription: description } = await getSiteCopy();
  return {
    title: "About",
    description,
    alternates: { canonical: "/about" },
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "profile",
      url: "/about",
      title: "About",
      description,
      images: [SITE_OG_IMAGE],
    },
  };
}

export default async function AboutPage() {
  const { isEnabled: isDraft } = await draftMode();
  const about = await getAbout(isDraft ? "drafts" : "published");

  return (
    <div>
      <AboutContent
        heading={about?.heading}
        bio={<PortableText value={(about?.bio ?? []) as PortableTextBlock[]} />}
        email={about?.email}
        linkedinUrl={about?.linkedinUrl}
        githubUrl={about?.githubUrl}
      />
    </div>
  );
}
