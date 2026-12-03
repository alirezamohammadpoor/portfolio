import { defineType, defineField } from "sanity";

export const about = defineType({
  name: "about",
  title: "About",
  type: "document",
  fields: [
    defineField({
      name: "intro",
      title: "Home intro",
      description: "The statement at the top of the home page.",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "role",
      title: "Role line",
      description:
        "What you do, in a few words (no full stop). Used for the home page heading, the site's search and share description, and the share card.",
      type: "string",
    }),
    defineField({
      name: "metaDescription",
      title: "About page description",
      description: "The About page's description in search results and link previews.",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "heading",
      title: "Heading",
      type: "string",
    }),
    defineField({
      name: "bio",
      title: "Bio",
      type: "array",
      // Paragraphs only: the page renders the bio without list or heading
      // styles, and animates its <p>s.
      of: [{ type: "block", styles: [{ title: "Normal", value: "normal" }], lists: [] }],
    }),
    defineField({
      name: "email",
      title: "Email",
      type: "string",
    }),
    defineField({
      name: "linkedinUrl",
      title: "LinkedIn URL",
      type: "url",
    }),
    defineField({
      name: "githubUrl",
      title: "GitHub URL",
      type: "url",
    }),
  ],
});
