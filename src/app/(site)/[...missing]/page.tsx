import { notFound } from "next/navigation";

/**
 * Any URL no other route takes (a typo, an old link) lands here, so its 404
 * ((site)/not-found.tsx) renders inside the site's layout: a cover clicked
 * there morphs into its project like on the home. Through global-not-found,
 * a document of its own, the click was a full page load with no morph.
 * Static routes and the project and journal slugs win over this catch-all;
 * /studio belongs to the other root layout.
 */

// One path known at build, like the project slugs; every other URL renders
// on request, all the way to its 404 (without known params the build looks
// for a shared shell and stops on the layout's usePathname).
export function generateStaticParams() {
  return [{ missing: ["404"] }];
}

export default async function Missing({ params }: { params: Promise<{ missing: string[] }> }) {
  // Read the URL first: thrown during the build, notFound() would end the
  // prerender of the route itself.
  await params;
  notFound();
}
