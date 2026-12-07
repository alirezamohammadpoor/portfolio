"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useLenis } from "lenis/react";
import { Link } from "@/lib/viewTransitions";
import { ENGLISH_NAME, SHORT_NAME } from "@/lib/name";
import { useModalFocus } from "@/hooks/useModalFocus";
import { EASE_OUT_CSS } from "@/lib/motion";
import type { BarData } from "@/sanity/lib/bar";
import dynamic from "next/dynamic";
import { PANEL_H, panelSize } from "./bar/panelSize";
import ProjectRowLayout from "./bar/ProjectRow";
import { useBarState, type BarProject, type WorkOpen } from "@/lib/barProject";
import { usePageTransition } from "@/context/TransitionContext";
import { RETURN_FLIGHT, returnFlightSource } from "@/lib/returnFlight";
import { isPlainLeftClick } from "@/lib/clicks";

// The panels load on their own, off the first page load: fetched when the
// browser is idle, or as soon as a pointer or focus reaches their button.
const loadWork = () => import("./bar/WorkPanel");
const loadAbout = () => import("./bar/AboutBody");
const WorkPanel = dynamic(loadWork);
const AboutBody = dynamic(loadAbout);
const preloadPanels = () => {
  void loadWork();
  void loadAbout();
};

type Panel = "work" | "about";
type Shown = Panel | "details";

/** Laptop widths: compact at rest, as wide as the open panel needs. */
const WIDTH: Record<Shown | "none", string> = {
  none: "16rem",
  work: "min(64rem, calc(100vw - 48px))",
  // About is one column (Narrow, 11-27): the capsule draws in to it.
  about: "min(40rem, calc(100vw - 48px))",
  details: "40rem",
};

/** Laptop width at rest with a project row docked: room for the test name on one line. */
const DOCKED_W = "26rem";

/** Phone width open: the grid margins. */
const PHONE_OPEN = "calc(100vw - 2 * var(--grid-margin))";

const ITEM =
  "relative flex h-11 items-center rounded-full transition-[color,scale] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] select-none touch-manipulation before:absolute before:-inset-x-2 before:-inset-y-1 before:content-['']";

/**
 * The site bar (Capsule, picked 11-16 from /lab/bar): one centred frost
 * capsule reading Work · name · About, spanning the margins on a phone and
 * compact on a laptop. Work and About open inside the capsule, under its
 * row, as tall as what they hold, and the capsule widens to them on a
 * laptop. The name is the way home.
 */
export default function Header({ bar }: { bar: BarData }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lenis = useLenis();
  // A panel belongs to the page it was opened on: a link taken from inside
  // it (a project, a post, the name) lands with it closed.
  const pathname = usePathname();
  const [openOn, setOpenOn] = useState<{ panel: Panel; path: string } | null>(null);
  const userOpen: Panel | null = openOn && openOn.path === pathname ? openOn.panel : null;
  // A project page can dock its title in the capsule's second row
  // (/lab/project); "docked" and "title" open the details inside the
  // capsule too, "overlay" keeps the stage's own frost overlay.
  const { chrome, project: barProject, workOpen } = useBarState();
  // A project opened from Work flies its preview into card 1 (Fade, Ali 11-17);
  // `flight` is what the capsule does meanwhile, until the page is up.
  const router = useRouter();
  const { startTransition, isTransitioning, pageRevealed, id: transitionId } = usePageTransition();
  const [started, setStarted] = useState<{ mode: NonNullable<WorkOpen>; id: number } | null>(null);
  // Over once the page is up (or the transition gave up); a later morph
  // from elsewhere has another id.
  const flight =
    started && started.id === transitionId && isTransitioning && !pageRevealed
      ? { ...started, leaving: true }
      : null;
  const holding = flight?.mode === "hold";
  // Between two project pages the row stays (Ali, 12-03): the page going
  // away clears it a moment before the next one sets it, which folded the
  // Pebble shut and opened it again. Until then it holds the name the row
  // was about to show, without the controls of a page that has gone.
  const [held, setHeld] = useState<BarProject | null>(null);
  const onProject = pathname.startsWith("/project/");
  const nextHeld = barProject
    ? barProject.next
      ? { ...barProject, title: barProject.next.title, label: null, replay: null, next: null, detailsOpen: false }
      : { ...barProject, replay: null, detailsOpen: false }
    : onProject
      ? held
      : null;
  if (barProject && (held?.title !== nextHeld?.title)) setHeld(nextHeld);
  if (!barProject && !onProject && held) setHeld(null);
  const row = barProject ?? (onProject ? held : null);
  const docked = row !== null && chrome !== "pill";
  const detailsInBar = docked && (chrome === "docked" || chrome === "title");
  // Work and About take the row's place (Ali, 12-07): the row folds away as
  // the panel opens, so the panel sits right under Work · name · About, and
  // comes back as it closes. The details stay under it, as the row opens them.
  const rowAway = docked && (userOpen !== null || holding);
  const open: Shown | null = holding
    ? "work"
    : (userOpen ?? (detailsInBar && barProject?.detailsOpen ? "details" : null));
  // Mounted through the close, so the panel can fold away.
  const [shown, setShown] = useState<Shown | null>(open);
  if (open !== null && shown !== open) setShown(open);
  const closeDetails = barProject?.closeDetails;
  const close = useCallback(() => {
    setOpenOn(null);
    closeDetails?.();
  }, [closeDetails]);
  const toggle = (panel: Panel) => {
    if (barProject?.detailsOpen) barProject.closeDetails();
    setOpenOn((o) =>
      o && o.path === pathname && o.panel === panel ? null : { panel, path: pathname },
    );
  };
  const toggleDetails = () => {
    setOpenOn(null);
    barProject?.toggleDetails();
  };
  const showing = open ?? shown;

  // The way back (RETURN_FLIGHT): from a project page the name flies the
  // clip being watched into its card on the home carousel. Without a
  // paintable clip, or with a modifier key, it is the plain link.
  const flyHome = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!RETURN_FLIGHT || !onProject || isTransitioning || !isPlainLeftClick(e)) return;
    const slug = decodeURIComponent(pathname.slice("/project/".length).split("/")[0] ?? "");
    const source = slug ? returnFlightSource(slug) : null;
    if (!source) return;
    e.preventDefault();
    startTransition(source);
    router.push("/");
  };

  const openProject = (href: string, preview: HTMLElement | null) => {
    if (!workOpen) return false;
    // The flight starts from what the preview paints: the lead's clip once
    // it has a frame, otherwise the lead's still (the others sit at 0).
    const video = preview?.querySelector<HTMLVideoElement>("[data-current] video");
    const still = preview?.querySelector<HTMLImageElement>("img[data-lead]");
    const r = (video && video.readyState >= 2 ? video : still)?.getBoundingClientRect();
    const rect = r && { top: r.top, left: r.left, width: r.width, height: r.height };
    const source =
      !rect || !rect.width
        ? null
        : video && video.readyState >= 2 && video.videoWidth
          ? { mediaType: "video" as const, sourceVideoElement: video, sourceRect: rect }
          : still && (still.currentSrc || still.src)
            ? {
                mediaType: "image" as const,
                imageUrl: still.currentSrc || still.src,
                sourceRect: rect,
              }
            : null;
    if (!source) return false;
    startTransition(source);
    router.push(href);
    setStarted({ mode: workOpen, id: transitionId + 1 });
    return true;
  };
  // The project already on screen: the panel closes and the stage goes back
  // to card 1, the cover the preview showed (a post just closes the panel).
  const openCurrent = () => {
    close();
    barProject?.toStart();
  };
  // shrink: the list and text fade (120ms), then the window folds while the
  // video is still flying. fade: the capsule is out of sight by then, so it
  // closes underneath. hold: stays open until the page is up.
  const flightMode = flight?.mode;
  useEffect(() => {
    if (!flightMode || flightMode === "hold") return;
    const t = setTimeout(() => setOpenOn(null), flightMode === "shrink" ? 120 : 160);
    return () => clearTimeout(t);
  }, [flightMode]);

  // The Work panel's chunk can still be loading on a fast first open: focus
  // moves in once it has mounted (scrollRef lives inside it), not before.
  const [workMounted, setWorkMounted] = useState(false);
  const onWorkMounted = useCallback(() => setWorkMounted(true), []);
  useModalFocus(open !== null && (open !== "work" || workMounted), rootRef, scrollRef, close);

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback ?? window.clearTimeout;
    const id = idle(preloadPanels);
    return () => cancel(id);
  }, []);

  // Unmount after the fold even when its transitionend never comes (a
  // route change during a view transition, reduced motion).
  useEffect(() => {
    if (open !== null || shown === null) return;
    const t = setTimeout(() => setShown(null), 400);
    return () => clearTimeout(t);
  }, [open, shown]);

  // The page holds still under an open panel.
  useEffect(() => {
    if (open === null) return;
    lenis?.stop();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
      lenis?.start();
    };
  }, [open, lenis]);

  const tone = (me: Panel) => (open === null || open === me ? "text-primary" : "text-secondary");

  return (
    <>
      <div ref={rootRef}>
        <header
          data-site-bar
          className="fixed left-1/2 [view-transition-name:site-bar] top-[calc(env(safe-area-inset-top)+12px)] w-[var(--bar-w-m)] -translate-x-1/2 z-50 flex flex-col overflow-hidden text-sub desktop:text-body shadow-[inset_0_1px_0_rgb(255_255_255/0.9),0_1px_2px_rgb(0_0_0/0.06),0_10px_24px_-6px_rgb(0_0_0/0.14),0_28px_56px_-12px_rgb(0_0_0/0.16)] motion-safe:transition-[width,border-radius] desktop:top-[calc(env(safe-area-inset-top)+16px)] desktop:w-[var(--bar-w)]"
          style={
            {
              opacity: flight?.mode === "fade" ? 0 : 1,
              transitionProperty:
                flight || workOpen === "fade" ? "width, opacity, border-radius" : undefined,
              "--bar-w": open ? WIDTH[open] : docked ? DOCKED_W : WIDTH.none,
              // Phone (Ali 11-17, "more petite"): compact at rest, the margins
              // open or with a project row docked.
              "--bar-w-m": open || docked ? PHONE_OPEN : "16rem",
              // An open panel may use the screen down to 12px above its
              // bottom edge: the bar row and the gaps come off it.
              "--panel-max": docked && !rowAway ? "calc(100dvh - 156px)" : "calc(100dvh - 96px)",
              // Pebble (Ali picked A, 11-17): full round shut, rounder open.
              borderRadius: open ? "var(--bar-r-open)" : "var(--bar-r)",
              ...panelSize(bar),
              transitionDuration:
                flight || workOpen === "fade" ? `320ms, ${flight ? 160 : 200}ms, 320ms` : "320ms",
              transitionTimingFunction: EASE_OUT_CSS,
            } as CSSProperties
          }
        >
          {/* The frost is its own layer, so the open panel shares it (never
              two blurs). */}
          <span
            aria-hidden
            className="frost-strong pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
          />
          {/* Open, the window covers a lot of page: a denser fill keeps what
              is behind from showing through as a soft grey block. */}
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-bg/90 transition-opacity duration-200 ${open ? "opacity-100" : "opacity-0"}`}
          />
          <nav
            aria-label="Site"
            className="mx-auto grid h-11 w-full max-w-[16rem] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-x-5 px-[18px] text-[14px] leading-5"
          >
            <button
              type="button"
              onClick={() => toggle("work")}
              onPointerEnter={preloadPanels}
              onFocus={preloadPanels}
              aria-expanded={open === "work"}
              aria-controls="bar-panel"
              className={`${ITEM} justify-self-start ${tone("work")}`}
            >
              Work
            </button>
            <Link
              href="/"
              onClick={(e) => {
                close();
                flyHome(e);
              }}
              className={`relative flex h-11 items-center whitespace-nowrap text-[14px] ${open ? "text-secondary" : "text-primary"}`}
              aria-label={ENGLISH_NAME}
            >
              {SHORT_NAME}
            </Link>
            {/* /about stays a real page for a new tab or a shared link. */}
            <a
              href="/about"
              aria-expanded={open === "about"}
              aria-controls="bar-panel"
              onPointerEnter={preloadPanels}
              onFocus={preloadPanels}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                e.preventDefault();
                toggle("about");
              }}
              className={`${ITEM} justify-self-end ${tone("about")}`}
            >
              About
            </a>
          </nav>

          {/* Second row on a project page: the title and the centred clip's
              A/B test ("title" keeps only the title here). */}
          <div
            className="grid motion-safe:transition-[grid-template-rows]"
            style={{
              gridTemplateRows: docked && !rowAway ? "1fr" : "0fr",
              transitionDuration: "320ms",
              transitionTimingFunction: EASE_OUT_CSS,
            }}
          >
            {/* Away, its text goes first (120ms) so the fold never clips a
                line mid-word; back, it fades in once there is room for it. */}
            <div
              className="min-h-0 overflow-hidden"
              inert={rowAway}
              style={{
                opacity: rowAway ? 0 : 1,
                transition: rowAway
                  ? `opacity 120ms ${EASE_OUT_CSS}`
                  : `opacity 200ms ${EASE_OUT_CSS} 120ms`,
              }}
            >
              {row && docked && (
                <ProjectRowLayout
                  title={row.title}
                  label={chrome !== "title" ? row.label : null}
                  replay={chrome !== "title" ? row.replay : null}
                  detailsOpen={row.detailsOpen}
                  dim={Boolean(userOpen)}
                  controls={chrome === "overlay" ? "project-details" : "bar-panel"}
                  onToggle={toggleDetails}
                  next={row.next}
                />
              )}
            </div>
          </div>

          {/* The panel opens inside the capsule, under its row, as tall as
              what it holds. */}
          <div
            className="grid motion-safe:transition-[grid-template-rows]"
            style={{
              gridTemplateRows: open ? "1fr" : "0fr",
              transitionDuration: "320ms",
              transitionTimingFunction: EASE_OUT_CSS,
            }}
            onTransitionEnd={(e) => {
              if (e.target === e.currentTarget && !open) setShown(null);
            }}
          >
            <div className="min-h-0 overflow-hidden">
              {showing && (
                <div
                  key={showing}
                  id="bar-panel"
                  role="dialog"
                  aria-modal="true"
                  aria-label={
                    showing === "work"
                      ? "Work"
                      : showing === "about"
                        ? "About"
                        : `${barProject?.title ?? "Project"} details`
                  }
                  // Laid out at the open width from the first frame (Ali, 11-17):
                  // on a laptop the capsule widens around the panel and clips
                  // it, instead of the text reflowing as the width grows.
                  className="bar-panel-in relative left-1/2 w-[var(--panel-w-m)] -translate-x-1/2 pt-4 desktop:w-[var(--panel-w)] desktop:pt-6"
                  style={
                    {
                      "--panel-w": WIDTH[showing],
                      "--panel-w-m": PHONE_OPEN,
                      opacity: open && !flight?.leaving ? 1 : 0,
                      transition: `opacity ${open && !flight ? 200 : 120}ms ${EASE_OUT_CSS}`,
                    } as CSSProperties
                  }
                >
                  {showing === "work" ? (
                    <WorkPanel
                      bar={bar}
                      scrollRef={scrollRef}
                      onOpenProject={openProject}
                      onOpenCurrent={openCurrent}
                      onMounted={onWorkMounted}
                    />
                  ) : showing === "details" ? (
                    <div
                      ref={scrollRef}
                      tabIndex={-1}
                      data-lenis-prevent
                      className="max-h-[var(--panel-max)] overflow-y-auto overscroll-contain outline-none"
                    >
                      {barProject?.details}
                    </div>
                  ) : bar.about ? (
                    <div
                      ref={scrollRef}
                      tabIndex={-1}
                      data-lenis-prevent
                      className={`${PANEL_H} overflow-y-auto overscroll-contain outline-none`}
                    >
                      <AboutBody about={bar.about} />
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        </header>
        {/* A light scrim keeps the page from competing with the open capsule.
            It fades its colour, not its opacity: Safari on iOS tints the
            area above the page from a fixed element's background colour
            even at opacity 0, which painted it grey. */}
        <div
          aria-hidden
          onClick={close}
          className={`fixed inset-0 z-[49] transition-colors duration-200 ${open && !flight ? "bg-black/10" : "pointer-events-none bg-transparent"}`}
        />
      </div>
    </>
  );
}
