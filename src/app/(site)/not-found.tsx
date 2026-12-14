import { getProjects } from "@/sanity/lib/data";
import NotFoundWork from "@/components/NotFoundWork";

/**
 * The 404 inside the site: a typo URL (through [...missing]) or a project or
 * journal post that is not published (anymore). Most visitors here followed
 * an old link to a project, so every live project is one click away as a
 * still cover (Ali picked the still covers, 12-09).
 */
export default async function NotFound() {
  const projects = await getProjects("published").catch(() => []);
  return <NotFoundWork projects={projects} />;
}
