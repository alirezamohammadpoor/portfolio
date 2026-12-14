import type { Metadata } from "next";
import { ViewTransitions } from "@/lib/viewTransitions";
import Header from "@/components/layout/Header";
import GsapProvider from "@/components/layout/GsapProvider";
import { TransitionProvider } from "@/context/TransitionContext";
import TransitionOverlay from "@/components/layout/TransitionOverlay";
import NotFoundWork from "@/components/NotFoundWork";
import { getBarData } from "@/sanity/lib/bar";
import { getProjects } from "@/sanity/lib/data";
import { SITE_URL } from "@/lib/site";
import "@/styles/globals.css";

/**
 * The last-resort 404: typo URLs go to (site)/[...missing] and render in the
 * site's layout, so this only shows for a URL no route at all takes (one
 * under /studio's root layout, say). Next renders it outside every layout, so it sets up the document and the
 * site's chrome itself, like (site)/layout.tsx: the Pebble on top and the
 * same page as (site)/not-found.tsx, every live project as a still cover
 * (Ali picked the still covers, 12-09).
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "404 | Ali Reza Mohammad Poor",
  description: "Page not found.",
  robots: { index: false, follow: false },
};

export default async function GlobalNotFound() {
  const [bar, projects] = await Promise.all([
    getBarData(),
    getProjects("published").catch(() => []),
  ]);
  return (
    <ViewTransitions>
      <html lang="en">
        <body className="font-sans">
          <GsapProvider>
            <TransitionProvider>
              <Header bar={bar} />
              <main className="pt-[var(--header-height)] min-h-[calc(100dvh-var(--header-height))]">
                <NotFoundWork projects={projects} />
              </main>
              <TransitionOverlay />
            </TransitionProvider>
          </GsapProvider>
        </body>
      </html>
    </ViewTransitions>
  );
}
