"use client";

import { useRef } from "react";
import NextLink from "next/link";
import { Link } from "@/lib/viewTransitions";
import type { PortableTextBlock } from "next-sanity";
import { PortableText } from "next-sanity";
import type { PROJECT_BY_SLUG_QUERY_RESULT } from "@/sanity/types";
import { portableTextComponents } from "@/components/portableText/components";
import { EASE_OUT_CSS } from "@/lib/motion";
import CopyButton, { CopyThenOpenLink } from "@/components/CopyButton";
import { useModalFocus } from "@/hooks/useModalFocus";

type Project = NonNullable<PROJECT_BY_SLUG_QUERY_RESULT>;

/**
 * The project's text over the whole gallery (Ali, 11-04, after elodiefabbri.com):
 * the page itself is only media, and the name pill at the top opens this. The
 * gallery stays visible behind a blur; Esc, the Close pill or a click outside
 * the text closes it. Case study and Visit live here, not on the page.
 */
export default function ProjectDetailsOverlay({
  project,
  open,
  onClose,
  reduceMotion,
}: {
  project: Project;
  open: boolean;
  onClose: () => void;
  reduceMotion: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  useModalFocus(open, rootRef, closeRef, onClose);

  // One beat (choreograph): the frost and the text arrive together in
  // 240 ms, the text rising 8 px; closing is faster (160 ms) and all at once,
  // a plain fade. Reduced motion keeps the fade, drops the rise. Visibility
  // flips at once on open (a transitioning element is still hidden when
  // focus moves to Close) and after the fade on close.
  const ms = open ? 240 : 160;
  const fade = `opacity ${ms}ms ${EASE_OUT_CSS}, visibility 0s${open ? "" : ` linear ${ms}ms`}`;
  // On close the text only fades; it drops back to its start offset once
  // it is invisible (the delayed 0 s transform), ready for the next open.
  const lift = open
    ? `transform ${reduceMotion ? 0 : ms}ms ${EASE_OUT_CSS}, opacity ${ms}ms ${EASE_OUT_CSS}`
    : `opacity ${ms}ms ${EASE_OUT_CSS}, transform 0s ${ms}ms`;

  return (
    <div
      ref={rootRef}
      id="project-details"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title ?? "Project"} details`}
      aria-hidden={!open}
      className="frost-strong absolute inset-0 z-40"
      style={{
        opacity: open ? 1 : 0,
        visibility: open ? "visible" : "hidden",
        transition: fade,
      }}
    >
      <div
        className="absolute inset-0 overflow-y-auto"
        data-lenis-prevent
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          className="mx-auto flex min-h-full max-w-[44rem] flex-col px-margin pt-20 pb-28 desktop:pt-24"
          style={{
            transform: open || reduceMotion ? "none" : "translateY(8px)",
            opacity: open ? 1 : 0,
            transition: lift,
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <ProjectDetailsText project={project} />
        </div>
      </div>
      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        tabIndex={open ? 0 : -1}
        className="frost-soft absolute bottom-8 left-1/2 inline-flex h-9 -translate-x-1/2 cursor-pointer items-center rounded-full px-4 text-sub uppercase font-medium text-primary transition-[scale] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] select-none active:scale-[0.97]"
      >
        Close
      </button>
    </div>
  );
}

/**
 * The project's text: the short line leads, then the description, the
 * stack and the links. Shared by the overlay and by the capsule bar, which
 * opens the details inside itself in the /lab/project directions.
 */
export function ProjectDetailsText({
  project,
  compact = false,
}: {
  project: Project;
  compact?: boolean;
}) {
  const description =
    Array.isArray(project.fullDescription) && project.fullDescription.length > 0
      ? (project.fullDescription as PortableTextBlock[])
      : null;
  if (compact) {
    return (
      <div className="px-margin pb-6 desktop:pb-8">
        {/* The short line already sits on the home card (and in link
            previews), so it only stands in when there is no long text. */}
        {!description && project.shortDescription && (
          <p className="text-lead text-primary">{project.shortDescription}</p>
        )}
        {description && (
          <div className="text-sub text-primary desktop:text-body [&_p+p]:mt-3">
            <PortableText value={description} components={portableTextComponents} />
          </div>
        )}
        {project.techStack && project.techStack.length > 0 && (
          <TechStack stack={project.techStack} className="mt-5 desktop:mt-6" />
        )}
        <DetailsLinks project={project} />
      </div>
    );
  }
  return (
    <>
      {!description && project.shortDescription && (
        <p className="text-h3 text-primary desktop:text-h2 desktop:text-center">
          {project.shortDescription}
        </p>
      )}
      {description && (
        <div className="text-sub text-primary desktop:text-lead [&_p+p]:mt-4">
          <PortableText value={description} components={portableTextComponents} />
        </div>
      )}
      {project.techStack && project.techStack.length > 0 && (
        <TechStack stack={project.techStack} className="mt-6 desktop:mt-10" />
      )}
      <DetailsLinks project={project} />
    </>
  );
}

/** The stack under a grey "Built with" eyebrow, 12 px on phone and 14 px on
 *  laptop, the same as the links (Ali, 12-07, option A on the Figma page
 *  "Tech stack · 12-07"). */
function TechStack({ stack, className = "" }: { stack: string[]; className?: string }) {
  return (
    <div className={`text-sub desktop:text-[14px] desktop:leading-5 ${className}`}>
      <p data-case-eyebrow className="text-secondary">
        Built with
      </p>
      <p className="mt-1 text-primary">{stack.join(", ")}</p>
    </div>
  );
}

/**
 * The project's links, short, in one row like the About panel's foot (Ali,
 * 12-07): the case study, the site, its password right after the site it
 * unlocks, then the code.
 */
function DetailsLinks({ project }: { project: Project }) {
  const link = "w-fit hover:opacity-60";
  const caseStudy = project.caseStudy?.slug?.current ? (
    <Link href={`/journal/${project.caseStudy.slug.current}`} className={link}>
      Read the case study
    </Link>
  ) : null;
  const rest = (
    <>
      {/* With a password, Visit the site copies it, shows the toast, then
          opens the site; a password alone stays a copy button. */}
      {project.siteUrl && project.sitePassword ? (
        <CopyThenOpenLink
          href={project.siteUrl}
          value={project.sitePassword}
          toast="Password copied"
          className={link}
        >
          Visit the site
          <span className="sr-only"> (copies the password, opens in a new tab)</span>
        </CopyThenOpenLink>
      ) : project.siteUrl ? (
        <NextLink href={project.siteUrl} target="_blank" rel="noopener noreferrer" className={link}>
          Visit the site<span className="sr-only"> (opens in a new tab)</span>
        </NextLink>
      ) : project.sitePassword ? (
        <CopyButton
          value={project.sitePassword}
          label="Password"
          toast="Password copied"
          className={`${link} cursor-pointer text-left`}
        />
      ) : null}
      {project.repoUrl && (
        <NextLink href={project.repoUrl} target="_blank" rel="noopener noreferrer" className={link}>
          GitHub<span className="sr-only"> (opens in a new tab)</span>
        </NextLink>
      )}
    </>
  );

  return (
    <div
      data-case-links
      className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sub text-primary desktop:text-[14px] desktop:leading-5"
    >
      {caseStudy}
      {rest}
    </div>
  );
}
