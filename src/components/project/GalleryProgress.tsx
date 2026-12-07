"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { PREV_PROJECT } from "@/lib/prevProject";
import Image from "next/image";
import type { PROJECT_BY_SLUG_QUERY_RESULT } from "@/sanity/types";
import { imageUrl, fileUrl } from "@/sanity/lib/image";
import { EASE_OUT_CSS } from "@/lib/motion";
import { GridIcon, ROUND_BUTTON } from "@/components/project/ProjectSwitcher";

type Project = NonNullable<PROJECT_BY_SLUG_QUERY_RESULT>;
type GalleryItem = NonNullable<Project["gallery"]>[number];
type NextProject = Project["nextProject"];

type Props = {
  gallery: GalleryItem[];
  index: number;
  onEnd: boolean;
  /** The next project's preview card is centred: the row steps aside for the Pebble. */
  atPreview: boolean;
  nextProject: NextProject;
  title: string;
  isDesktop: boolean;
  reduceMotion: boolean;
  onSelect: (i: number) => void;
  onNavigateNext?: () => void;
  /** The previous project (PREV_PROJECT): its cover leads the row. */
  prevProject?: NextProject;
  onNavigatePrev?: () => void;
  /** Opens every project (ProjectSwitcher): the round button leading the row. */
  onOpenIndex?: () => void;
  indexOpen?: boolean;
};

/**
 * The gallery's progress (Figma "Gallery · progress ideas", 11-04, Ali picked
 * F): a filmstrip of tiny thumbnails at the bottom centre, the current one
 * outlined, the next project's cover last. Every thumbnail jumps to its
 * clip; the last one hands off. Once the next project's card is centred
 * the row steps aside and the Pebble offers that project.
 */
export default function GalleryProgress(props: Props) {
  return <Filmstrip {...props} />;
}

export function thumbSrc(item: GalleryItem): { image?: string; video?: string } {
  if (item._type === "galleryImage" && item.image?.asset)
    return { image: imageUrl(item.image, 160) };
  // A video's poster (its first frame, from Sanity) is a 160 px image; the
  // clip itself is only the fallback, a metadata fetch per thumb.
  if (item._type === "galleryVideo" && item.poster?.asset)
    return { image: imageUrl(item.poster, 160) };
  if (item._type === "galleryVideo" && item.video?.asset?._ref)
    return { video: fileUrl(item.video.asset._ref) };
  if (item._type === "galleryPhones") {
    const slot = item.phones?.find((p) => p.type === "image" && p.image?.asset) ?? item.phones?.[0];
    if (slot?.type === "image" && slot.image?.asset)
      return { image: imageUrl(slot.image as Parameters<typeof imageUrl>[0], 160) };
    if (slot?.poster?.asset)
      return { image: imageUrl(slot.poster as Parameters<typeof imageUrl>[0], 160) };
    if (slot?.video?.asset?._ref) return { video: fileUrl(slot.video.asset._ref) };
  }
  return {};
}

export function Thumb({ src, label }: { src: { image?: string; video?: string }; label: string }) {
  if (src.image) return <Image src={src.image} alt="" fill sizes="64px" className="object-cover" />;
  if (src.video)
    // First frame only: a paused, muted element at 0.1 s with metadata preload.
    return (
      <video
        src={`${src.video}#t=0.1`}
        muted
        playsInline
        preload="metadata"
        aria-label={label}
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  return null;
}

function Filmstrip({
  gallery,
  index,
  onEnd,
  atPreview,
  nextProject,
  title,
  isDesktop,
  reduceMotion,
  onSelect,
  onNavigateNext,
  prevProject,
  onNavigatePrev,
  onOpenIndex,
  indexOpen,
}: Props) {
  const next = nextProject?.firstMedia as GalleryItem | null | undefined;
  const nextSrc = next ? thumbSrc(next) : {};
  const hasNext = Boolean(nextProject?.slug?.current && onNavigateNext);
  const prev = prevProject?.firstMedia as GalleryItem | null | undefined;
  const prevSrc = prev ? thumbSrc(prev) : {};
  const hasPrev = Boolean(prevProject?.slug?.current && onNavigatePrev);
  // PREV_PROJECT (Ali, 12-07, Figma "Previous project in the filmstrip" C
  // and "Phone filmstrip · scrolling" E): a hairline as tall as the thumbs
  // sets the other projects apart from this one's clips, and on a phone the
  // thumbs keep their 40 px and the row slides with the slide instead of
  // shrinking to fit. Off: today's gap and fitted thumbs.
  const lines = PREV_PROJECT;
  const endGap = (side: "l" | "r") =>
    lines ? (
      <span
        aria-hidden
        className="h-[25px] w-px shrink-0 bg-black/[0.18] desktop:h-[35px]"
        style={{ margin: side === "l" ? "0 2px 0 4px" : "0 4px 0 2px" }}
      />
    ) : null;
  const endMargin = lines ? "" : "desktop:ml-3 ml-2";
  const ease = `200ms ${EASE_OUT_CSS}`;
  // Thumb size: 56×35 on laptop. On a phone 40×25 at most, smaller when the
  // row would run past the page margins (every thumb plus the next cover,
  // 6 px gaps and the 8 px before the cover, and the index button with
  // its 8 px when there is one).
  const shown = (gallery.length > 1 ? gallery.length : 0) + (hasNext ? 1 : 0) + (hasPrev ? 1 : 0);
  // Room each end takes beside the 6 px gap (8 px of gap).
  const endRoom = 8;
  const thumbW = isDesktop
    ? "56px"
    : lines
      ? "40px"
      : `min(40px, calc((100vw - 2 * var(--grid-margin) - ${(hasNext ? endRoom : 0) + (hasPrev ? endRoom : 0)}px - ${onOpenIndex ? 44 : 0}px - ${Math.max(0, shown - 1) * 6}px) / ${Math.max(1, shown)}))`;
  const thumbBox = { width: thumbW, aspectRatio: "56 / 35" };
  // With the next project's cover centred the strip steps aside: the
  // Pebble names that project and carries the way there (Ali picked C,
  // 11-27, "Next project in the Pebble").
  const handOver = atPreview && hasNext;

  // When the row is wider than the room between the margins (a phone) it
  // scrolls on its own under the finger, and each new slide glides it to
  // keep the current thumb centred, held at its ends. The left edge is a
  // plain cut; the right one fades while more of the row is off screen
  // (Ali, 12-07).
  const viewRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const firstPlace = useRef(true);
  useLayoutEffect(() => {
    if (!lines) return;
    const view = viewRef.current;
    const row = rowRef.current;
    if (!view || !row) return;
    const cur = row.querySelector<HTMLElement>('[aria-current="true"]');
    if (cur) {
      const max = view.scrollWidth - view.clientWidth;
      const left = Math.max(0, Math.min(max, cur.offsetLeft + cur.offsetWidth / 2 - view.clientWidth / 2));
      view.scrollTo({ left, behavior: firstPlace.current || reduceMotion ? "auto" : "smooth" });
      firstPlace.current = false;
    }
  }, [lines, index, gallery.length, hasPrev, hasNext, reduceMotion]);
  useLayoutEffect(() => {
    if (!lines) return;
    const view = viewRef.current;
    if (!view) return;
    const update = () => setMore(view.scrollLeft < view.scrollWidth - view.clientWidth - 1);
    update();
    view.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(view);
    if (rowRef.current) ro.observe(rowRef.current);
    return () => {
      view.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [lines]);
  return (
    <div
      data-stage-chrome="film"
      className="invisible absolute inset-x-0 bottom-0 z-30 flex justify-center px-margin pb-11 desktop:pb-7"
    >
      <div
        ref={viewRef}
        // The outline of the current thumb sits 3 px outside it: the view
        // keeps that room inside its scroll box.
        className={
          lines
            ? "relative -my-1 max-w-full overflow-x-auto overflow-y-hidden overscroll-x-contain py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            : "relative"
        }
        data-lenis-prevent={lines || undefined}
        style={
          lines && more
            ? { maskImage: "linear-gradient(90deg, #000 calc(100% - 24px), transparent)" }
            : undefined
        }
      >
        <div
          ref={rowRef}
          className={`flex items-center gap-1.5 desktop:gap-2 ${lines ? "w-max px-1" : ""}`}
          aria-hidden={handOver || undefined}
          inert={handOver || undefined}
          style={{
            opacity: handOver ? 0 : 1,
            transition: reduceMotion ? "none" : `opacity ${ease}`,
          }}
        >
          {onOpenIndex && (
            <button
              type="button"
              onClick={onOpenIndex}
              aria-label="All projects"
              aria-haspopup="dialog"
              aria-expanded={indexOpen ?? false}
              className={`${ROUND_BUTTON} mr-0.5 desktop:mr-1`}
            >
              <GridIcon />
            </button>
          )}
          {hasPrev && (
            <>
              <button
                type="button"
                onClick={onNavigatePrev}
                aria-label={`Previous project: ${prevProject?.title}`}
                className={`relative shrink-0 cursor-pointer overflow-hidden rounded-[2px] bg-tertiary active:scale-[0.96] ${lines ? "" : "mr-2 desktop:mr-3"}`}
                style={{
                  ...thumbBox,
                  opacity: 0.6,
                  transition: reduceMotion ? "none" : `opacity ${ease}`,
                }}
              >
                <Thumb src={prevSrc} label="" />
              </button>
              {endGap("l")}
            </>
          )}
          {gallery.length > 1 &&
            gallery.map((item, i) => (
              <button
                key={item._key}
                type="button"
                onClick={() => onSelect(i)}
                aria-label={`${title}, ${i + 1} of ${gallery.length}`}
                aria-current={i === index ? "true" : undefined}
                className="relative shrink-0 cursor-pointer overflow-hidden rounded-[2px] bg-tertiary transition-[scale] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96]"
                style={{
                  ...thumbBox,
                  opacity: i === index ? 1 : 0.6,
                  outline:
                    i === index ? "1.5px solid var(--color-primary)" : "1.5px solid transparent",
                  outlineOffset: 1.5,
                  transition: reduceMotion ? "none" : `opacity ${ease}, outline-color ${ease}`,
                }}
              >
                <Thumb src={thumbSrc(item)} label="" />
              </button>
            ))}
          {hasNext && endGap("r")}
          {hasNext && (
            <button
              type="button"
              onClick={onNavigateNext}
              aria-label={`Next project: ${nextProject?.title}`}
              className={`relative shrink-0 cursor-pointer overflow-hidden rounded-[2px] bg-tertiary active:scale-[0.96] ${endMargin}`}
              style={{
                ...thumbBox,
                opacity: onEnd ? 1 : 0.6,
                transition: reduceMotion ? "none" : `opacity ${ease}`,
              }}
            >
              <Thumb src={nextSrc} label="" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
