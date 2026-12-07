import type { ABOUT_QUERY_RESULT } from "@/sanity/types";
import CopyButton from "@/components/CopyButton";

export type Contact = Pick<NonNullable<ABOUT_QUERY_RESULT>, "email" | "linkedinUrl" | "githubUrl">;

/**
 * "Say hello by email, or find me on LinkedIn and GitHub.", with a link on
 * each channel the About document has. A missing channel drops out of the
 * sentence instead of leaving a dead word behind.
 */
export function ClosingLine({ contact }: { contact: Contact }) {
  // The journal's link style: a hairline under the word and a pistachio
  // sweep behind it on hover.
  const link = "link-highlight border-b border-primary";
  // "email" copies the address (Ali, 12-07): the toast under the bar shows
  // what was copied, which a mailto link can't promise on every device.
  const email = contact.email ? (
    <CopyButton
      value={contact.email}
      label="email"
      toast="Email copied"
      className={`${link} cursor-pointer`}
    />
  ) : null;
  const profiles = [
    contact.linkedinUrl ? (
      <a
        key="in"
        href={contact.linkedinUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={link}
      >
        LinkedIn
      </a>
    ) : null,
    contact.githubUrl ? (
      <a
        key="gh"
        href={contact.githubUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={link}
      >
        GitHub
      </a>
    ) : null,
  ].filter(Boolean);
  const findMe = profiles.length ? (
    <>
      find me on {profiles[0]}
      {profiles[1] ? <> and {profiles[1]}</> : null}
    </>
  ) : null;
  if (email && findMe)
    return (
      <>
        Say hello by {email}, or {findMe}.
      </>
    );
  if (email) return <>Say hello by {email}.</>;
  return <>Say hello, {findMe}.</>;
}
