import type { Metadata } from "next";
import PhoneQualityLab from "@/components/lab/phone-quality/PhoneQualityLab";

// Phone clip quality (12-03): live phone clips (0.2 to 0.4 Mbit/s, status bar
// baked in) against new encodes of the same masters, plus the card test.
// Not linked, not indexed.
export const metadata: Metadata = {
  title: "Lab — Phone clips",
  robots: { index: false, follow: false },
};

export default function PhoneQualityLabPage() {
  return <PhoneQualityLab />;
}
