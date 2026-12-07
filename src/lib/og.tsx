import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { palette } from "@/lib/palette";

export const OG_SIZE = { width: 1200, height: 630 };

/** The short name on the share cards' pill, as on the site's own bar. */
export const OG_SHORT_NAME = "Ali Reza";

// The site sets Helvetica Neue, which can't ship inside the app; Inter is the
// nearest open face (OFL, licence beside the file). Read once per process.
let fontData: Promise<Buffer> | null = null;
const loadFont = () =>
  (fontData ??= readFile(join(process.cwd(), "assets/fonts/Inter-Regular.otf")));

async function ogOptions() {
  return {
    ...OG_SIZE,
    fonts: [
      { name: "Inter", data: await loadFont(), weight: 400 as const, style: "normal" as const },
    ],
  };
}

/** The card's ground: Inter on the site's background. */
export const OG_ROOT_STYLE = {
  width: "100%",
  height: "100%",
  display: "flex",
  position: "relative",
  background: palette.bg,
  color: palette.primary,
  fontFamily: "Inter",
} as const;

/** The white capsule of the site's bar. */
export const OG_PILL_STYLE = {
  display: "flex",
  alignItems: "center",
  borderRadius: 999,
  background: "rgba(255, 255, 255, 0.9)",
  boxShadow: "0 6px 24px rgba(0, 0, 0, 0.12)",
  letterSpacing: "-0.01em",
} as const;

/** The pill along the foot of a page's card: its name, then the short name in grey. */
export function OgNamePill({ title }: { title: string }) {
  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 40,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          ...OG_PILL_STYLE,
          height: 64,
          maxWidth: 1040,
          padding: "0 34px",
          gap: 18,
          fontSize: 24,
        }}
      >
        <span style={{ display: "block", lineClamp: 1 }}>{title}</span>
        <span style={{ color: palette.secondary, flexShrink: 0 }}>{OG_SHORT_NAME}</span>
      </div>
    </div>
  );
}

/**
 * Renders a share card now, so a failure is caught here instead of in the
 * response stream: @vercel/og's font fallback crashes on Arabic-script text,
 * which would make the route a 500 (no share image at all) for a project or
 * post with a Persian word in its title. On failure the name-only card is
 * served instead.
 */
export async function ogResponse(card: React.ReactElement, label: string): Promise<Response> {
  const options = await ogOptions();
  try {
    const res = new ImageResponse(card, options);
    const body = await res.arrayBuffer();
    return new Response(body, { status: res.status, headers: res.headers });
  } catch (err) {
    console.error(`OG image for ${label} failed to render, serving the name-only card:`, err);
    return new ImageResponse(
      <div style={{ ...OG_ROOT_STYLE, alignItems: "center", justifyContent: "center" }}>
        <div style={{ ...OG_PILL_STYLE, height: 96, padding: "0 56px", fontSize: 40 }}>
          {OG_SHORT_NAME}
        </div>
      </div>,
      options,
    );
  }
}
