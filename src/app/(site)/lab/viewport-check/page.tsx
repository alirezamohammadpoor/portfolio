import type { Metadata } from "next";
import ViewportCheckLab from "@/components/lab/viewport-check/ViewportCheckLab";

// Recording width check (12-03): the same shop page captured at 1440, 1280,
// 1200 and 1152 wide, shown in the layout B laptop card. A narrower recording
// makes the site's type bigger in the card, if the shop keeps its desktop
// layout at that width. Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Recording width",
  robots: { index: false, follow: false },
};

export default function ViewportCheckLabPage() {
  return <ViewportCheckLab />;
}
