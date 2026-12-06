import { getProjects } from "@/sanity/lib/data";
import { cropImageUrl } from "@/sanity/lib/image";
import { getSiteCopy } from "@/lib/siteCopy";
import { OG_PILL_STYLE, OG_ROOT_STYLE, OG_SHORT_NAME, OG_SIZE, ogResponse } from "@/lib/og";

export const alt = "Ali Reza Mohammad Poor — Developer";
export const size = OG_SIZE;
export const contentType = "image/png";

// The home page in one frame: the bar's capsule, the intro line and the
// flush row of covers, in the home's own order. Three covers fill the width
// (the third runs off the edge, as the drifting row does).
const ROW_H = 262;
const COVER_W = 420;
const ROW_COUNT = 3;

export default async function OpengraphImage() {
  const [{ intro }, projects] = await Promise.all([getSiteCopy(), getProjects().catch(() => [])]);
  const covers = projects
    .map((p) => p.coverPoster ?? p.coverMedia?.image)
    .filter((img) => img?.asset)
    .slice(0, ROW_COUNT)
    // A touch wider than 16:10, so the white strip some stills carry along
    // their bottom edge is cut; objectFit trims the sides back to the box.
    .map((img) => cropImageUrl(img!, COVER_W * 2, 500, "jpg"));

  return ogResponse(
    <div style={OG_ROOT_STYLE}>
      <div
        style={{
          position: "absolute",
          top: 22,
          left: 0,
          right: 0,
          display: "flex",
          justifyContent: "center",
        }}
      >
        <div style={{ ...OG_PILL_STYLE, height: 48, padding: "0 30px", fontSize: 19 }}>
          {OG_SHORT_NAME}
        </div>
      </div>
      <div
        style={{
          position: "absolute",
          left: 56,
          top: 112,
          width: 860,
          fontSize: 48,
          lineHeight: 1.12,
          letterSpacing: "-0.025em",
          display: "block",
          lineClamp: 3,
        }}
      >
        {intro}
      </div>
      <div style={{ position: "absolute", left: 0, bottom: 0, height: ROW_H, display: "flex" }}>
        {covers.map((src) => (
          <img
            key={src}
            src={src}
            alt=""
            width={COVER_W}
            height={ROW_H}
            style={{ objectFit: "cover", flexShrink: 0 }}
          />
        ))}
      </div>
    </div>,
    "home",
  );
}
