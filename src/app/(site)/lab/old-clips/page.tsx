import type { Metadata } from "next";
import OldClipsLab from "@/components/lab/old-clips/OldClipsLab";

// Old versus live laptop clips (12-03): the same scene as it was uploaded in
// April, in October and as it is live now, played in the layout B card.
// Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Old clips",
  robots: { index: false, follow: false },
};

export default function OldClipsLabPage() {
  return <OldClipsLab />;
}
