"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { imageUrl, fileUrl } from "@/sanity/lib/image";
import InlineClip from "@/components/project/InlineClip";
import {
  FrameBackground,
  PHONE_RADIUS,
  backgroundStyle,
  imageAspectFromRef,
} from "@/components/MediaFrame";
import { FRAME_PRESET, type ResolvedFrame } from "@/lib/mediaFrame";

type SanityImage = Parameters<typeof imageUrl>[0];

export type PhoneSlot = {
  _key?: string | null;
  type?: string | null;
  video?: { asset?: { _ref?: string } | null } | null;
  poster?: ({ asset?: unknown } & object) | null;
  image?: ({ asset?: unknown } & object) | null;
};

export const PHONE_ASPECT = 390 / 844;

/**
 * One to three phone screens side by side, each a still or a silent clip at
 * the phone's own ratio with rounded corners, no device frame. Used by the
 * gallery's phones row and the chapter "phones" media.
 *
 * No background: the screens share the row at full width on the page.
 * With a background (Sanity, per item or the project default): a panel
 * (16:10 on laptop, square on phones, `panelAspect`) in that colour (and
 * image), the screens standing centred at `size` % of its height (88 by
 * default).
 */
export default function PhonesRow({
  slots,
  frame,
  title,
  active,
  sizes,
  once,
  replay,
  onEndedChange,
  panelAspect = 16 / 10,
  zoomable = false,
  bgPosition,
}: {
  slots: PhoneSlot[];
  frame: ResolvedFrame;
  title: string;
  active: boolean;
  sizes: string;
  /** An A/B test row: clips play once and hold (see InlineClip). */
  once?: boolean;
  replay?: number;
  onEndedChange?: (ended: boolean) => void;
  /** The background panel's ratio: 16:10 on laptop, square on phones. */
  panelAspect?: number;
  /** Lab ?phones=c: a tap opens the screen at full height over a frost. */
  zoomable?: boolean;
  /** Lab: where the background photo sits in the panel (object-position). */
  bgPosition?: string;
}) {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  const list = slots.slice(0, 3);
  if (list.length === 0) return null;
  const size = frame.fit === "flush" ? FRAME_PRESET.phone : frame.size;

  const screens = list.map((slot, i) => (
    <div
      key={slot._key ?? i}
      onClick={zoomable ? () => setOpen(i) : undefined}
      className={`relative overflow-hidden ${zoomable ? "cursor-zoom-in" : ""} bg-tertiary/40 ${PHONE_RADIUS} ${frame.background ? "flex-none" : "min-w-0 flex-1"}`}
      style={
        frame.background
          ? { height: `${size}%`, aspectRatio: PHONE_ASPECT }
          : // A lone screen on the page would take the whole row and tower over
            // the viewport: it is held to about 70 % of the viewport's height.
            {
              aspectRatio: PHONE_ASPECT,
              maxWidth: list.length === 1 ? `calc(70svh * ${PHONE_ASPECT.toFixed(4)})` : undefined,
            }
      }
    >
      {slot.type === "video" && slot.video?.asset?._ref ? (
        <InlineClip
          src={fileUrl(slot.video.asset._ref)}
          poster={slot.poster?.asset ? imageUrl(slot.poster as SanityImage, 800) : undefined}
          label={`${title}, screen ${i + 1}`}
          active={active}
          once={once}
          replay={replay}
          onEndedChange={onEndedChange}
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      ) : slot.type === "image" && slot.image?.asset ? (
        <Image
          src={imageUrl(slot.image as SanityImage, 800)}
          alt={`${title}, screen ${i + 1}`}
          fill
          className="object-cover object-top"
          sizes={sizes}
        />
      ) : null}
    </div>
  ));

  const openSlot = open === null ? null : list[open];
  const overlay =
    zoomable && openSlot && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-label={`${title}, screen ${(open ?? 0) + 1}`}
            onClick={() => setOpen(null)}
            className="phones-zoom fixed inset-0 z-[100] flex items-center justify-center bg-[#f6f6f4]/85 backdrop-blur-xl"
          >
            <div
              className={`relative overflow-hidden bg-tertiary/40 ${PHONE_RADIUS}`}
              style={{
                height: "calc(100svh - 128px)",
                aspectRatio: PHONE_ASPECT,
                maxWidth: "calc(100vw - 32px)",
              }}
            >
              {openSlot.type === "video" && openSlot.video?.asset?._ref ? (
                <InlineClip
                  src={fileUrl(openSlot.video.asset._ref)}
                  poster={
                    openSlot.poster?.asset
                      ? imageUrl(openSlot.poster as SanityImage, 800)
                      : undefined
                  }
                  label={`${title}, screen ${(open ?? 0) + 1}, full size`}
                  className="absolute inset-0 h-full w-full object-cover object-top"
                />
              ) : openSlot.type === "image" && openSlot.image?.asset ? (
                <Image
                  src={imageUrl(openSlot.image as SanityImage, 1200)}
                  alt={`${title}, screen ${(open ?? 0) + 1}`}
                  fill
                  className="object-cover object-top"
                  sizes="90vw"
                />
              ) : null}
            </div>
            <button
              type="button"
              aria-label="Close"
              className="absolute top-4 right-4 flex h-11 w-11 items-center justify-center text-[28px] leading-none text-primary"
            >
              ×
            </button>
          </div>,
          document.body,
        )
      : null;

  if (!frame.background) {
    return (
      <div className="flex w-full justify-center gap-2 desktop:gap-4">
        {screens}
        {overlay}
      </div>
    );
  }

  return (
    <div
      className="relative flex w-full items-center justify-center overflow-hidden"
      style={{ aspectRatio: panelAspect, ...backgroundStyle(frame) }}
    >
      <FrameBackground
        background={frame.background}
        position={bgPosition}
        // The photo covers the panel: a panel narrower than the photo shows it
        // wider than the panel, so it loads at that width (crisp on a square).
        sizes={`${Math.round(100 * Math.max(1, (imageAspectFromRef(frame.background.image) ?? 1.6) / panelAspect))}vw`}
      />
      <div className="absolute inset-0 flex items-center justify-center gap-3 desktop:gap-8">
        {screens}
      </div>
      {overlay}
    </div>
  );
}
