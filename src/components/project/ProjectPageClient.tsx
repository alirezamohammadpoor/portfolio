"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import type { PROJECT_BY_SLUG_QUERY_RESULT } from "@/sanity/types";
import { usePageTransition } from "@/context/TransitionContext";
import {
  useTitleAnimation,
  useBodyAnimation,
  useInlineAnimation,
} from "@/hooks/useTextAnimation";
import { useGalleryScroll } from "@/hooks/useGalleryScroll";
import { dur, ease, maskOutText, prefersReducedMotion, stagger } from "@/lib/motion";
import { cloneSourceFromElement } from "@/lib/cloneSource";
import { CHAPTER_PAGE, LANDING_SIZES, landingKind, landingTop, showsChapters } from "@/lib/landing";
import { usePrefetchProject } from "@/hooks/usePrefetchProject";
import ReleaseHiddenVideo from "@/components/ReleaseHiddenVideo";
import ProjectStage from "@/components/project/ProjectStage";
import { warmPreviewVideo } from "@/components/project/NextProjectPreview";
import { DESKTOP_QUERY, useIsDesktop } from "@/hooks/useIsDesktop";
import ScrollProgress from "@/components/project/ScrollProgress";
import ProjectTextShell from "@/components/project/ProjectTextShell";
import { PREV_PROJECT } from "@/lib/prevProject";
import dynamic from "next/dynamic";

// The chapter page is parked (CHAPTER_PAGE in lib/landing): loaded only if a
// project renders it, so the gallery page doesn't ship it.
const ProjectChapters = dynamic(() => import("@/components/project/ProjectChapters"));

type Project = NonNullable<PROJECT_BY_SLUG_QUERY_RESULT>;

interface ProjectPageClientProps {
  project: Project;
  nextProject?: Project["nextProject"];
}

/**
 * Next keeps a left page mounted hidden (Activity) and shows the same
 * instance again on a push to its route, not only on back/forward. The
 * page tree below reads the running transition at mount (landingId, the
 * arrival refs in useGalleryScroll), so a re-shown instance could never
 * claim the clone aimed at it: the cover would stay fixed on screen. Keyed
 * on bfcacheId it mounts fresh on every push (the path that works) and is
 * still restored as it was on browser back/forward.
 */
export default function ProjectPageClient(props: ProjectPageClientProps) {
  const { bfcacheId } = useRouter();
  return <ProjectPageView key={bfcacheId} {...props} />;
}

function ProjectPageView({ project, nextProject }: ProjectPageClientProps) {
  const plainRouter = useRouter();
  const {
    isTransitioning: transitionRunning,
    id: transitionId,
    contentRevealed,
    pageRevealed,
    inPlace,
    animateClone,
    startTransition,
    markTargetReady,
  } = usePageTransition();
  // Only the page that mounted under a transition is its landing page. The
  // page being left (project → project) sees the same flags flip when it
  // starts the next one and must stay as it is until the route swaps:
  // hiding it there shows a blank page under the clone for as long as the
  // next route takes to arrive (noticeable on a dev server or a slow link).
  const [landingId] = useState(() => (transitionRunning ? transitionId : -1));
  const isTransitioning = transitionRunning && transitionId === landingId;
  const isDesktop = useIsDesktop();
  // A project with chapters is a case study: one scrolling page on every
  // breakpoint (brief-v2). Without them it keeps the gallery page.
  const hasChapters = showsChapters(project.chapters);
  // Media trees mount only on the client so a phone never requests the
  // desktop gallery's six videos from the server HTML (the server snapshot
  // of useIsDesktop is "desktop"). The text is still in the server HTML: see
  // the shell below.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const panelRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const descRef = useRef<HTMLDivElement>(null);
  const techRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const prevPreviewRef = useRef<HTMLDivElement>(null);

  const nextSlug = nextProject?.slug?.current ?? undefined;

  // Next project only, on arrival: its route and first media are ready long
  // before the reader reaches the end of the gallery. Previous gets nothing;
  // back navigation is cheap already.
  usePrefetchProject(nextSlug, nextProject?.firstMedia, LANDING_SIZES[landingKind(nextProject?.hasChapters)]);

  // Project → project reads as one page: the gallery column carries the
  // preview block up into the first-item slot (the same move the reader has
  // been making all the way down) while this page's text masks out. By the
  // time the route swaps, the preview already sits exactly where the next
  // page's first item renders, so the clone covers the swap without moving
  // and the next page's text masks in at once. On the stage (mobile) the
  // preview card is already centred where the first card lands, so it swaps
  // straight away. Falls back to a plain push when there is nothing to clone.
  // Always the plain router here, never the view-transition one: the root
  // slide (globals.css) must not run under the clone, and without a clone a
  // plain swap is still smoother than a slide that starts from a frozen
  // snapshot of a page scrolled to its end.
  const nextHasChapters = CHAPTER_PAGE && (nextProject?.hasChapters ?? false);
  const navigateNext = useCallback(() => {
    if (!nextSlug) return;
    const href = `/project/${nextSlug}`;
    const preview = previewRef.current;
    warmPreviewVideo(preview);
    if (!cloneSourceFromElement(preview, { allowLoadingVideo: true })) {
      plainRouter.push(href);
      return;
    }
    const swap = () => {
      const source = cloneSourceFromElement(preview, { allowLoadingVideo: true });
      if (!source) {
        plainRouter.push(href);
        return;
      }
      startTransition({ ...source, inPlace: true });
      plainRouter.push(href);
    };

    const gallery = preview?.closest<HTMLElement>("[data-project-gallery]") ?? null;
    // Where the next page's first media will sit once that page is scrolled
    // to the top (lib/landing.ts): the preview block already has its shape,
    // so after the slide the clone covers the swap without moving. Null for
    // the stage, whose card is centred by its own layout: the clone settles
    // onto it after the swap instead.
    const desktop = window.matchMedia(DESKTOP_QUERY).matches;
    const slotTop = landingTop(landingKind(nextHasChapters), desktop);
    if (!gallery || slotTop === null || !preview || prefersReducedMotion()) {
      swap();
      return;
    }
    const delta = preview.getBoundingClientRect().top - slotTop;
    maskOutText(panelRef.current);
    gsap.to(gallery, {
      y: -delta,
      duration: dur.page,
      ease: ease.inOut,
      overwrite: true,
      onComplete: swap,
    });
  }, [nextSlug, nextHasChapters, plainRouter, startTransition]);

  // The previous project (PREV_PROJECT): its cover sits left of slide 1 on
  // the stage and opens in place onto its own slide 1, the stage half of
  // navigateNext above (the stage's card is centred by its own layout, so
  // the clone settles onto the next page's card 1 after the swap).
  const prevSlug = PREV_PROJECT ? (project.prevProject?.slug?.current ?? undefined) : undefined;
  const navigatePrev = useCallback(() => {
    if (!prevSlug) return;
    const href = `/project/${prevSlug}`;
    const preview = prevPreviewRef.current;
    warmPreviewVideo(preview);
    const source = cloneSourceFromElement(preview, { allowLoadingVideo: true });
    if (source) startTransition({ ...source, inPlace: true });
    plainRouter.push(href);
  }, [prevSlug, plainRouter, startTransition]);

  // Any project from the switcher: the picked cover is that project's first
  // card, so it morphs in place onto the page it opens, like the next pill.
  const navigateTo = useCallback(
    (slug: string, media: HTMLElement | null) => {
      const href = `/project/${slug}`;
      const source = prefersReducedMotion() ? null : cloneSourceFromElement(media);
      if (source) startTransition({ ...source, inPlace: true });
      plainRouter.push(href);
    },
    [plainRouter, startTransition],
  );

  const {
    galleryRef,
    firstImageRef,
    progressFillRef,
    pullRef,
    onFirstReady,
  } = useGalleryScroll({
    // The wheel pull past the bottom edge belongs to the scrolling chapter
    // page. The stage never scrolls (fixed), so there it would start on the
    // first wheel tick and hand off after a few trackpad flicks, whatever
    // card is centred; the stage has its own stepper and end-of-strip hand-off.
    nextProjectSlug: hasChapters ? nextSlug : undefined,
    isTransitioning,
    inPlace,
    animateClone,
    markTargetReady,
    mounted,
    navigateNext,
    verticalPage: hasChapters,
  });

  // Shown again after leaving for the next project (browser back; Next keeps
  // the page mounted hidden and runs the effects again): the column is still
  // where the slide left it, so it goes back to rest before the first paint.
  // The hero text re-enters on its own, its hooks run again as well.
  useLayoutEffect(() => {
    const column = galleryRef.current;
    if (column) gsap.set(column, { clearProps: "transform" });
  }, []);

  // Chrome (counter, footer) waits for the whole morph. So does the text on
  // a home → project arrival (Ali, 10-29: the media lands first, then the
  // text comes in); project → project keeps masking it in once the clone is
  // ~40 % of the way (contentRevealed), since that hand-off barely moves. The
  // key is stable from "go" onwards so the end of the morph does not re-run
  // it. The page under the clone shows a couple of frames before the clone goes.
  const skip = isTransitioning && !pageRevealed;
  const textWaiting = isTransitioning && !(inPlace ? contentRevealed : pageRevealed);
  const textKey = textWaiting ? "wait" : "go";

  // `mounted` is a dependency because the panel renders one tick after this
  // component: without it a direct load (or an arrival whose text is never
  // "waiting", project → project) runs the hooks once against empty refs and
  // the text simply appears.
  const textDeps = [textKey, mounted];
  // Title → description → meta row (tech and links on one beat), the site's
  // out curve, one stagger step apart.
  useTitleAnimation(titleRef, panelRef, { duration: dur.text, skip: textWaiting, dependencies: textDeps });
  useBodyAnimation(descRef, panelRef, { duration: dur.text, delay: stagger, skip: textWaiting, dependencies: textDeps });
  useBodyAnimation(techRef, panelRef, { duration: dur.text, delay: 2 * stagger, skip: textWaiting, dependencies: textDeps });
  useInlineAnimation(linksRef, panelRef, "a:not([data-pill])", { duration: dur.text, delay: 2 * stagger, skip: textWaiting, dependencies: textDeps });

  // Pill button animation (SplitText mask clips rounded corners)
  useGSAP(
    () => {
      if (textWaiting || !linksRef.current) return;
      const pills = linksRef.current.querySelectorAll("[data-pill]");
      if (!pills.length) return;
      gsap.fromTo(
        pills,
        { yPercent: 40, autoAlpha: 0 },
        { yPercent: 0, autoAlpha: 1, duration: dur.text, ease: ease.out, delay: 2 * stagger },
      );
    },
    { scope: panelRef, dependencies: textDeps },
  );

  // Mobile and tablet get the stage (horizontal strip, pills); laptop and up
  // keep the fixed info panel + vertical gallery. Only one tree mounts, so a
  // phone never decodes the desktop gallery's videos.
  // Before the client picks a layout the server HTML carries the project's
  // text (title, description, stack, links) for both breakpoints, so a
  // crawler, a share preview or a visitor without JS gets the page instead of
  // an empty main. It is invisible: the real tree replaces it on mount and
  // masks the text in, as on any arrival.
  if (!mounted) return <ProjectTextShell project={project} />;

  if (hasChapters) {
    return (
      <ReleaseHiddenVideo>
        <ProjectChapters
          project={project}
          hidden={skip}
          textHidden={textWaiting}
          panelRef={panelRef}
          titleRef={titleRef}
          descRef={descRef}
          techRef={techRef}
          linksRef={linksRef}
          galleryRef={galleryRef}
          firstImageRef={firstImageRef}
          onFirstReady={onFirstReady}
          nextProject={nextProject}
          previewRef={previewRef}
          onNavigateNext={nextSlug ? navigateNext : undefined}
        />
        {!skip && (
          <ScrollProgress
            progressFillRef={progressFillRef}
            pullRef={pullRef}
            nextProjectSlug={nextSlug}
            nextProjectTitle={nextProject?.title}
          />
        )}
      </ReleaseHiddenVideo>
    );
  }

  // Every other project is the stage, laptop and phone alike (11-04).
  return (
    // The stage holds the media too, so it stays hidden until the clone
    // has landed (no double image).
    <ReleaseHiddenVideo>
      <ProjectStage
        project={project}
        hidden={skip}
        firstCardRef={firstImageRef}
        onFirstReady={onFirstReady}
        previewRef={previewRef}
        onNavigateNext={nextSlug ? navigateNext : undefined}
        prevPreviewRef={prevPreviewRef}
        onNavigatePrev={prevSlug && prevSlug !== project.slug?.current ? navigatePrev : undefined}
        onNavigateTo={navigateTo}
        isDesktop={isDesktop}
      />
    </ReleaseHiddenVideo>
  );
}
