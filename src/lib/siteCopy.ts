import { getAbout, getJournalPage } from "@/sanity/lib/data";
import { SITE_NAME } from "./site";

// The site's own words (intro, role line, page descriptions) live in Sanity:
// About holds the intro, the role line and the About page description, the
// Journal Page document holds the Journal's. These fallbacks only fill a
// field that is still empty, so a missing field never leaves a blank.
const FALLBACK_ROLE = "Frontend developer";

const clean = (s: string | null | undefined) => s?.trim() || null;
const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export async function getSiteCopy() {
  const about = await getAbout().catch(() => null);
  const role = clean(about?.role) ?? FALLBACK_ROLE;
  const siteDescription = `Portfolio of ${SITE_NAME}, ${lowerFirst(role)}.`;
  return {
    /** "Frontend developer working across design and code": no full stop. */
    role,
    intro: clean(about?.intro) ?? `${role}.`,
    siteDescription,
    aboutDescription: clean(about?.metaDescription) ?? siteDescription,
  };
}

export async function getJournalDescription() {
  const page = await getJournalPage().catch(() => null);
  return clean(page?.metaDescription) ?? clean(page?.description) ?? `Journal of ${SITE_NAME}.`;
}
