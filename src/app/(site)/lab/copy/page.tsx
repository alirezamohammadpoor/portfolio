import type { Metadata } from "next";
import { getBarData } from "@/sanity/lib/bar";
import CopyLab from "@/components/lab/copy/CopyLab";

// Copy feedback directions (Ali, 12-07): the pistachio "Click to copy" pill
// reads off in the bar. Three ways that stay inside the Pebble and Saturn
// system. Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Copy",
  robots: { index: false, follow: false },
};

export default async function CopyLabPage() {
  const bar = await getBarData();
  return <CopyLab email={bar.about?.email ?? "hello@alirezamp.com"} />;
}
