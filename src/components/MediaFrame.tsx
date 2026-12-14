import Image from "next/image";
import type { CSSProperties, ReactNode, Ref } from "react";
import { imageUrl } from "@/sanity/lib/image";
import type { ResolvedFrame } from "@/lib/mediaFrame";

/**
 * Rounded screen corners for phone recordings (no device frame). Same
 * rounding as the phone baked into Stronger's cover film (40 px on a
 * 715 x 1548 screen), as a share of the screen so it scales with the phone
 * and stays clear of the page inside.
 */
export const PHONE_RADIUS = "rounded-[5.6%/2.6%]";

/**
 * The background a media item sits on: its colour, with an optional image
 * over it at reduced opacity. Drawn by the page, never recorded into the clip.
 */
export function FrameBackground({
  background,
  sizes = "100vw",
  position,
}: {
  background: NonNullable<ResolvedFrame["background"]>;
  sizes?: string;
  /** object-position; else the image's Sanity hotspot, else the centre. */
  position?: string;
}) {
  const hotspot = (background.image as { hotspot?: { x?: number; y?: number } | null } | null)
    ?.hotspot;
  const objectPosition =
    position ??
    (hotspot && typeof hotspot.x === "number" && typeof hotspot.y === "number"
      ? `${(hotspot.x * 100).toFixed(1)}% ${(hotspot.y * 100).toFixed(1)}%`
      : undefined);
  return background.image ? (
    <Image
      src={imageUrl(background.image as Parameters<typeof imageUrl>[0], 2000)}
      alt=""
      fill
      className="object-cover"
      style={{ opacity: background.imageOpacity, objectPosition }}
      sizes={sizes}
    />
  ) : null;
}

/** Width / height of a Sanity image from its asset id (image-<hash>-WxH-ext). */
export function imageAspectFromRef(image: unknown): number | null {
  const ref = (image as { asset?: { _ref?: string } } | null)?.asset?._ref;
  const m = ref?.match(/-(\d+)x(\d+)-/);
  return m ? Number(m[1]) / Number(m[2]) : null;
}

export const backgroundStyle = (frame: ResolvedFrame): CSSProperties | undefined =>
  frame.background?.colour ? { backgroundColor: frame.background.colour } : undefined;

/**
 * One media item in its box. Flush: the box takes the media's ratio and the
 * media fills it. Laptop: same box ratio, the media inset on its background
 * at `size` % of the width. Phone: a 4:5 box with the recording standing
 * centred at `size` % of the height, rounded, no device frame (Pritch-style
 * tiles). `children` fill the media box (absolute, inset 0).
 */
export default function MediaFrame({
  frame,
  mediaAspect,
  className = "",
  boxClassName = "",
  sizes,
  mediaRef,
  children,
}: {
  frame: ResolvedFrame;
  /** Width / height of the recording or image. */
  mediaAspect: number;
  className?: string;
  /** Extra classes on the media box (e.g. a placeholder fill). */
  boxClassName?: string;
  sizes?: string;
  /** The media box itself (not the background): e.g. the clone's landing rect. */
  mediaRef?: Ref<HTMLDivElement>;
  children: ReactNode;
}) {
  if (frame.fit === "flush") {
    return (
      <div
        ref={mediaRef}
        className={`relative w-full overflow-hidden ${boxClassName} ${className}`}
        style={{ aspectRatio: mediaAspect, ...backgroundStyle(frame) }}
      >
        {children}
      </div>
    );
  }

  const phone = frame.fit === "phone";
  const inner: CSSProperties = phone
    ? { height: `${frame.size}%`, aspectRatio: mediaAspect }
    : { width: `${frame.size}%`, aspectRatio: mediaAspect };

  return (
    <div
      className={`relative flex w-full items-center justify-center overflow-hidden ${className}`}
      style={{ aspectRatio: phone ? 4 / 5 : mediaAspect, ...backgroundStyle(frame) }}
    >
      {frame.background && <FrameBackground background={frame.background} sizes={sizes} />}
      <div
        ref={mediaRef}
        className={`relative overflow-hidden ${phone ? PHONE_RADIUS : ""} ${boxClassName}`}
        style={inner}
      >
        {children}
      </div>
    </div>
  );
}
