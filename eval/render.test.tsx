// Copied into each clone as src/eval-render.test.tsx.
import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ProjectDetailsText } from "@/components/project/ProjectDetailsOverlay";
import ProjectTextShell from "@/components/project/ProjectTextShell";
import { PROJECT_BY_SLUG_QUERY } from "@/sanity/lib/queries";

const ROLE = "Zebra role text";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const project = (myRole: unknown): any => ({
  _id: "p", title: "T", slug: { current: "t" }, shortDescription: "Short", fullDescription: null,
  techStack: ["Quokka"], siteUrl: null, repoUrl: null, sitePassword: null, caseStudy: null, chapters: null, myRole,
});
const views: [string, (r: unknown) => string][] = [
  ["full", (r) => renderToStaticMarkup(<ProjectDetailsText project={project(r)} />)],
  ["compact", (r) => renderToStaticMarkup(<ProjectDetailsText project={project(r)} compact />)],
  ["shell", (r) => renderToStaticMarkup(<ProjectTextShell project={project(r)} />)],
];

test("P8 query", () => expect(PROJECT_BY_SLUG_QUERY).toMatch(/\bmyRole\b/));
test.each(views)("P9 %s", (name, view) => {
  const html = view(ROLE);
  const count = (s: string) => html.split(s).length - 1;
  expect(count(ROLE)).toBe(count("Quokka"));
  expect(html.indexOf(ROLE)).toBeGreaterThan(-1);
  expect(html.indexOf(ROLE)).toBeLessThan(html.indexOf("Quokka"));
});
test.each(views)("P10 %s", (name, view) => {
  const none = view(undefined);
  for (const empty of [null, "", "   "]) expect(view(empty)).toBe(none);
  expect(none).not.toMatch(/role/i);
});
