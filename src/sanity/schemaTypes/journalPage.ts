import { defineType, defineField } from "sanity";

export const journalPage = defineType({
  name: "journalPage",
  title: "Journal Page",
  type: "document",
  fields: [
    defineField({
      name: "description",
      title: "Description",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "metaDescription",
      title: "Search and share description",
      description: "The Journal page's description in search results and link previews.",
      type: "text",
      rows: 2,
    }),
  ],
  preview: {
    prepare: () => ({ title: "Journal Page" }),
  },
});
