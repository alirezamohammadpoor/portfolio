import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { ViewTransitions } from "@/lib/viewTransitions";
import { Analytics } from "@vercel/analytics/next";
import Header from "@/components/layout/Header";
import GsapProvider from "@/components/layout/GsapProvider";
import { TransitionProvider } from "@/context/TransitionContext";
import TransitionOverlay from "@/components/layout/TransitionOverlay";
import DraftModeTools from "@/components/layout/DraftModeTools";
import { getBarData } from "@/sanity/lib/bar";
import JsonLd from "@/components/seo/JsonLd";
import "@/styles/globals.css";

import { SITE_URL as siteUrl, OPEN_GRAPH_BASE, SITE_OG_IMAGE } from "@/lib/site";
import { getSiteCopy } from "@/lib/siteCopy";

// Only what every page shares. The home's canonical, URL and titles live on
// its own page (src/app/(site)/page.tsx): set here they were inherited by
// every page that does not override them, so the lab pages pointed their
// canonical at the home. Twitter is the card type alone, so each page's
// card fills from its own openGraph instead of the home's titles.
export async function generateMetadata(): Promise<Metadata> {
  const { siteDescription } = await getSiteCopy();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: "Ali Reza Mohammad Poor | Developer",
      template: "%s | Ali Reza Mohammad Poor",
    },
    description: siteDescription,
    openGraph: {
      ...OPEN_GRAPH_BASE,
      type: "website",
      images: [SITE_OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
    },
  };
}

// The browser chrome above the page (iOS Safari's status bar area, Android's
// address bar) takes the page's own background instead of a default grey.
export const viewport: Viewport = {
  themeColor: "#f7f7f7",
};

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // The bar's own read carries the links too: no "about" tag on every page.
  const bar = await getBarData();
  const about = bar.about;

  const sameAs = [about?.linkedinUrl, about?.githubUrl].filter(
    (u): u is string => typeof u === "string" && u.length > 0,
  );

  const personLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: "Ali Reza Mohammad Poor",
    url: siteUrl,
    jobTitle: "Frontend developer",
    ...(sameAs.length > 0 && { sameAs }),
  };

  const websiteLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Ali Reza Mohammad Poor",
    url: siteUrl,
    inLanguage: "en",
    author: { "@type": "Person", name: "Ali Reza Mohammad Poor", url: siteUrl },
  };

  return (
    <ViewTransitions>
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="preconnect" href="https://cdn.sanity.io" />
          <JsonLd data={[personLd, websiteLd]} />
          {/* Home entry gate, before hydration: the first load of the home in
              a browser session (or any load with ?reel) plays the entry
              (src/lib/reel.ts) and keeps the page content hidden until it
              has landed (src/lib/intro.ts). Reduced motion skips it. The
              home layouts lab borrows the entry and plays it on every load at
              laptop width. */}
          <script
            dangerouslySetInnerHTML={{
              __html:
                '(function(){try{var lab=(location.pathname==="/lab/home-layouts"&&innerWidth>=1200);if((lab||location.pathname==="/")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){if(lab||/[?&]reel/.test(location.search)||!sessionStorage.getItem("home-reel")){document.documentElement.dataset.intro="pending";document.documentElement.dataset.reel="pending"}}}catch(e){}})()',
            }}
          />
        </head>
        <body className="font-sans">
          <GsapProvider>
            <TransitionProvider>
              <Header bar={bar} />
              <main className="pt-[var(--header-height)] min-h-[calc(100dvh-var(--header-height))]">
                {children}
              </main>
              <TransitionOverlay />
            </TransitionProvider>
          </GsapProvider>
          <Suspense fallback={null}>
            <DraftModeTools />
          </Suspense>
          <Analytics />
        </body>
      </html>
    </ViewTransitions>
  );
}
