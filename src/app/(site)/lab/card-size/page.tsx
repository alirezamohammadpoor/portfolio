import type { Metadata } from "next";
import CardSizeLab from "@/components/lab/card-size/CardSizeLab";

// Laptop clip card size (Ali, 12-03): the card shows the whole site at about
// 65 % of its size on a 1440 laptop. Pick a size here, then open a project to
// see the real page with it. Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Card size",
  robots: { index: false, follow: false },
};

export default function CardSizeLabPage() {
  return <CardSizeLab />;
}
