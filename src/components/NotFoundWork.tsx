"use client";

import { useRef } from "react";
import Link from "next/link";
import { getImageProps } from "next/image";
import type { PROJECTS_QUERY_RESULT } from "@/sanity/types";
import { imageUrl } from "@/sanity/lib/image";
import { href, useOpenProject } from "@/components/home/carousel";
import { useTitleAnimation, useBodyAnimation } from "@/hooks/useTextAnimation";

/**
 * The 404's page: one sentence on what happened, then every live project as
 * a still cover with its title. Stills only, no clips: an error page should
 * not pull six videos. A click morphs the still into the project page, like
 * the home row.
 */
export default function NotFoundWork({ projects }: { projects: PROJECTS_QUERY_RESULT }) {
  const scopeRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const open = useOpenProject();

  useTitleAnimation(titleRef, scopeRef);
  useBodyAnimation(bodyRef, scopeRef, { delay: 0.3 });

  const live = projects.filter((p) => p.slug?.current);

  return (
    <div
      ref={scopeRef}
      className="flex min-h-[calc(100dvh-var(--header-height))] flex-col px-margin pb-6 pt-8 desktop:pt-12"
    >
      <h1 ref={titleRef} className="text-h3 desktop:text-h1">
        <span className="text-secondary">404</span> This page has moved or is gone.
      </h1>
      <p ref={bodyRef} className="mt-4 text-sub text-primary desktop:mt-6 desktop:text-lead">
        {live.length > 0 ? (
          "Every project is below."
        ) : (
          <Link href="/" className="link-underline">
            Go back to the work.
          </Link>
        )}
      </p>

      {live.length > 0 && (
        <ul className="mt-12 grid grid-cols-2 gap-x-2 gap-y-6 desktop:mt-16 desktop:grid-cols-3 desktop:gap-x-4 desktop:gap-y-10">
          {live.map((project) => {
            const poster = project.coverPoster?.asset
              ? getImageProps({
                  src: imageUrl(project.coverPoster, 1200),
                  alt: "",
                  fill: true,
                  sizes: "(min-width: 75rem) 33vw, 50vw",
                }).props
              : null;
            return (
              <li key={project._id}>
                <Link
                  href={href(project)}
                  onClick={(e) => open(e, project)}
                  className="group block"
                >
                  <span className="relative block aspect-[16/10] overflow-hidden bg-black/5">
                    {poster && (
                      // eslint-disable-next-line @next/next/no-img-element -- getImageProps gives the srcset
                      <img
                        {...poster}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    )}
                  </span>
                  <span className="mt-2 block text-body">{project.title}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
