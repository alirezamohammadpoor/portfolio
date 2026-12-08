import { defineType, defineField } from "sanity";
import { paletteField, defaultBackgroundField } from "./mediaFrame";

// Shared by chapters and the tests inside a test switcher.
const chapterTextField = defineField({
  name: "text",
  title: "Text",
  type: "array",
  of: [
    {
      type: "block",
      styles: [{ title: "Normal", value: "normal" }],
      lists: [],
      marks: {
        decorators: [
          { title: "Strong", value: "strong" },
          { title: "Emphasis", value: "em" },
        ],
        annotations: [
          {
            name: "link",
            title: "Link",
            type: "object",
            fields: [
              defineField({
                name: "href",
                title: "URL",
                type: "url",
                validation: (rule) =>
                  rule.required().uri({ allowRelative: true, scheme: ["http", "https", "mailto"] }),
              }),
            ],
          },
        ],
      },
    },
  ],
});

const phoneSlotFields = [
  defineField({
    name: "type",
    title: "Type",
    type: "string",
    options: { list: ["image", "video"], layout: "radio", direction: "horizontal" },
    initialValue: "video",
    validation: (rule) => rule.required(),
  }),
  defineField({
    name: "image",
    title: "Still",
    type: "image",
    options: { hotspot: true },
    hidden: ({ parent }) => parent?.type !== "image",
  }),
  defineField({
    name: "video",
    title: "Clip",
    type: "file",
    options: { accept: "video/*" },
    hidden: ({ parent }) => parent?.type !== "video",
  }),
  defineField({
    name: "poster",
    title: "Poster",
    type: "image",
    hidden: ({ parent }) => parent?.type !== "video",
  }),
];

// A chapter's media: a still, a clip or a phones row, on a background. A
// test in the switcher fills one phone-shaped box, so its media has no
// phones option (`mediaField({ phones: false })`).
function mediaField({ phones }: { phones: boolean }) {
  const types = [
    { title: "Image", value: "image" },
    { title: "Video", value: "video" },
    ...(phones ? [{ title: "Phones (one to three screens)", value: "phones" }] : []),
  ];
  return defineField({
    name: "media",
    title: "Media",
    type: "object",
    fields: [
      defineField({
        name: "type",
        title: "Type",
        type: "string",
        options: { list: types, layout: "radio" },
        initialValue: "video",
        validation: (rule) => rule.required(),
      }),
      ...(phones
        ? [
            defineField({
              name: "phones",
              title: "Screens",
              description:
                "One to three phone screens side by side, each a still or a clip. Record at the phone's own ratio (390×844 or 1080×2340), flush, no device frame.",
              type: "array",
              of: [
                {
                  type: "object",
                  name: "phoneSlot",
                  fields: phoneSlotFields,
                  preview: {
                    select: { type: "type" },
                    prepare: ({ type }) => ({ title: type === "image" ? "Still" : "Clip" }),
                  },
                },
              ],
              validation: (rule) => rule.max(3),
              hidden: ({ parent }) => parent?.type !== "phones",
            }),
          ]
        : []),
      defineField({
        name: "image",
        title: "Image",
        type: "image",
        options: { hotspot: true },
        hidden: ({ parent }) => parent?.type !== "image",
      }),
      defineField({
        name: "video",
        title: "Video",
        type: "file",
        options: { accept: "video/*" },
        hidden: ({ parent }) => parent?.type !== "video",
      }),
      defineField({
        name: "poster",
        title: "Poster",
        type: "image",
        description: "First frame of the video, shown until it loads.",
        hidden: ({ parent }) => parent?.type !== "video",
      }),
      defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
    ],
  });
}

const chapterMediaField = mediaField({ phones: true });
const abTestMediaField = mediaField({ phones: false });

const chapterCaptionField = defineField({
  name: "caption",
  title: "Caption",
  type: "text",
  rows: 2,
  description: "One line under the media. Numbers are welcome here.",
});

export const project = defineType({
  name: "project",
  title: "Project",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "shortDescription",
      title: "Short Description",
      type: "text",
      rows: 2,
    }),
    defineField({
      name: "fullDescription",
      title: "Full Description",
      type: "array",
      of: [
        {
          type: "block",
          marks: {
            annotations: [
              {
                name: "link",
                title: "Link",
                type: "object",
                fields: [
                  defineField({
                    name: "href",
                    title: "URL",
                    type: "url",
                    validation: (rule) =>
                      rule
                        .required()
                        .uri({ allowRelative: true, scheme: ["http", "https", "mailto"] }),
                  }),
                ],
              },
              {
                name: "glossary",
                title: "Glossary Term",
                type: "object",
                icon: () => "💡",
                fields: [
                  defineField({
                    name: "explanation",
                    title: "ELI5 Explanation",
                    type: "text",
                    rows: 2,
                    description: "Simple explanation a non-technical person would understand",
                    validation: (rule) => rule.required(),
                  }),
                ],
              },
              {
                name: "richPreview",
                title: "Rich Preview",
                type: "object",
                icon: () => "🎬",
                fields: [
                  defineField({
                    name: "videoUrl",
                    title: "Video URL",
                    type: "url",
                    description:
                      "Direct URL to an mp4/webm file (e.g. a Sanity file asset). Page links such as YouTube do not play. Leave empty if using an image.",
                  }),
                  defineField({
                    name: "image",
                    title: "Image",
                    type: "image",
                    options: { hotspot: true },
                    description: "Image to show in the preview. Used if no video URL is provided.",
                    fields: [
                      defineField({
                        name: "alt",
                        title: "Alt text",
                        type: "string",
                        description: "Describe the image for screen readers.",
                      }),
                    ],
                  }),
                  defineField({
                    name: "url",
                    title: "Link URL",
                    type: "url",
                    description: "Where 'See more →' links to",
                  }),
                  defineField({
                    name: "label",
                    title: "Label",
                    type: "string",
                    description:
                      "Optional label above the preview (e.g. 'FKA twigs × Gentle Monster')",
                  }),
                ],
              },
            ],
          },
        },
        {
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Alt text",
              type: "string",
              description: "Describe the image for screen readers and search engines.",
              validation: (rule) => rule.required().warning("Add alt text for accessibility."),
            }),
          ],
        },
      ],
    }),
    defineField({
      name: "techStack",
      title: "Tech Stack",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "tags" },
    }),
    defineField({
      name: "siteUrl",
      title: "Site URL",
      type: "url",
    }),
    defineField({
      name: "repoUrl",
      title: "Repository URL",
      description: "Public GitHub repo. Shown as View the code on GitHub in the project details.",
      type: "url",
      validation: (rule) => rule.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "sitePassword",
      title: "Site Password",
      description:
        "Optional password for Shopify dev-store gate. Shown as a copy button; user pastes it into Shopify's password prompt after clicking Visit.",
      type: "string",
    }),
    defineField({
      name: "caseStudy",
      title: "Case Study",
      type: "reference",
      to: [{ type: "journalPost" }],
    }),
    defineField({
      name: "coverMedia",
      title: "Cover Media",
      description:
        "Cover on the home and the first frame of the morph, drawn 16:10 on every row. Export flush at 16:10 (1920×1200), no bars; a phone recording goes in the gallery, not here.",
      type: "object",
      fields: [
        defineField({
          name: "type",
          title: "Type",
          type: "string",
          options: { list: ["image", "video"], layout: "radio" },
          initialValue: "image",
          validation: (rule) => rule.required(),
        }),
        defineField({
          name: "image",
          title: "Image",
          type: "image",
          options: { hotspot: true },
          hidden: ({ parent }) => parent?.type !== "image",
        }),
        defineField({
          name: "video",
          title: "Video",
          type: "file",
          options: { accept: "video/*" },
          hidden: ({ parent }) => parent?.type !== "video",
        }),
        defineField({
          name: "poster",
          title: "Poster",
          description:
            "The video's first frame as a still (same size, JPEG). It shows, blurred and then sharp, while the clip loads, so a cover is never an empty box. Left empty, the cover uses the first gallery clip's poster when it is the same video.",
          type: "image",
          hidden: ({ parent }) => parent?.type !== "video",
        }),
        defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
      ],
    }),
    paletteField,
    defaultBackgroundField,
    defineField({
      name: "homeLayout",
      title: "Home layout",
      description:
        "Where this project's cover and text sit on the home canvas (laptop; phones stack everything full width). Leave empty to let the row take the next shape in the cycle.",
      type: "string",
      options: {
        layout: "radio",
        list: [
          { title: "Wide media left, text on the right", value: "wide-left" },
          { title: "Wide media right, text on the left", value: "wide-right" },
          { title: "Media centred, text on the right", value: "centre" },
          { title: "Full width, text under it", value: "full" },
          { title: "Narrow media left, text beside it", value: "narrow-left" },
          { title: "Small media right, text on the left", value: "small-right" },
        ],
      },
    }),
    defineField({
      name: "homeTextAlign",
      title: "Home text position",
      description:
        "Where the text hangs on the media's edge: top, middle or bottom. Not used by the full bleed layout.",
      type: "string",
      options: {
        layout: "radio",
        direction: "horizontal",
        list: [
          { title: "Top", value: "top" },
          { title: "Middle", value: "middle" },
          { title: "Bottom", value: "bottom" },
        ],
      },
      hidden: ({ parent }) => parent?.homeLayout === "full",
    }),
    defineField({
      name: "heroLayout",
      title: "Project page opener",
      description:
        "Which side the landing media takes on the project page. Leave empty to alternate per project. Case-study (chapter) projects only: the gallery page has no opener.",
      type: "string",
      hidden: ({ document }) =>
        !(Array.isArray(document?.chapters) && document.chapters.length > 0),
      options: {
        layout: "radio",
        direction: "horizontal",
        list: [
          { title: "Media right, text left", value: "media-right" },
          { title: "Media left, text right", value: "media-left" },
        ],
      },
    }),
    defineField({
      name: "playInOrder",
      title: "Play the gallery in order",
      description:
        "Each clip plays once and the gallery moves on to the next by itself; the last one holds its result. Any swipe, scroll, key or tap hands control back to the visitor, and the clips loop as usual. For a gallery that tells one story in order (e.g. TRY Devops).",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "gallery",
      title: "Gallery",
      description:
        "Mixed images, videos and phone pairs shown in the project page gallery. Drag to reorder. The first item opens the page: the home cover morphs onto it, so make it an image or a video, not phones.",
      type: "array",
      validation: (rule) =>
        rule.custom((items) =>
          Array.isArray(items) &&
          items[0] &&
          ["galleryPhones", "galleryApp"].includes((items[0] as { _type?: string })._type ?? "")
            ? "The first item opens the page (the home cover morphs onto it): make it an image or a video."
            : true,
        ),
      of: [
        {
          type: "object",
          name: "galleryImage",
          title: "Image",
          fields: [
            defineField({
              name: "image",
              title: "Image",
              type: "image",
              options: { hotspot: true },
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
          ],
          preview: {
            select: { media: "image" },
            prepare: () => ({ title: "Image" }),
          },
        },
        {
          type: "object",
          name: "galleryVideo",
          title: "Video",
          fields: [
            defineField({
              name: "video",
              title: "Video",
              type: "file",
              options: { accept: "video/*" },
              validation: (rule) => rule.required(),
            }),
            defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
            defineField({
              name: "poster",
              title: "Poster",
              type: "image",
              description:
                "The clip's first frame, shown until the clip has loaded. Filled in by scripts/sanity/video-posters.mjs; run it again after replacing the clip.",
            }),
            defineField({
              name: "videoWidth",
              title: "Clip width",
              type: "number",
              readOnly: true,
              description:
                "Pixels, read from the clip by scripts/sanity/video-posters.mjs, so the card has its shape before the clip loads.",
            }),
            defineField({
              name: "videoHeight",
              title: "Clip height",
              type: "number",
              readOnly: true,
            }),
            defineField({
              name: "phoneVideo",
              title: "Phone clip",
              type: "file",
              options: { accept: "video/*" },
              description:
                "Optional. A cut of the same clip made for phones (e.g. 4:5 portrait), played below the desktop breakpoint instead of the clip above.",
            }),
            defineField({
              name: "phonePoster",
              title: "Phone poster",
              type: "image",
              description: "The phone clip's first frame, shown until it has loaded.",
            }),
            defineField({
              name: "phoneVideoWidth",
              title: "Phone clip width",
              type: "number",
              readOnly: true,
            }),
            defineField({
              name: "phoneVideoHeight",
              title: "Phone clip height",
              type: "number",
              readOnly: true,
            }),
            defineField({
              name: "label",
              title: "Pill label",
              type: "string",
              description:
                'Optional. Names this clip in the pill above the filmstrip while it is centred, e.g. "Prototype – Shop the Look". The clip loops as usual. An A/B test name takes its place when both are set.',
            }),
            defineField({
              name: "excerpt",
              title: "Excerpt",
              type: "text",
              rows: 2,
              description:
                "Optional. One or two short sentences shown under the pill while this clip is centred, e.g. what the prototype or the test does.",
              validation: (rule) => rule.max(140),
            }),
          ],
          preview: {
            select: { label: "label" },
            prepare: ({ label }) => ({ title: label || "Video" }),
          },
        },
        {
          type: "object",
          name: "galleryPhones",
          title: "Phones",
          description:
            "Two or three phone screens side by side on the page, each a still or a clip, e.g. a product page still next to a menu clip. Record at the phone's own ratio, flush, no device frame.",
          fields: [
            defineField({
              name: "phones",
              title: "Screens",
              type: "array",
              of: [
                {
                  type: "object",
                  name: "phoneSlot",
                  fields: phoneSlotFields,
                  preview: {
                    select: { type: "type" },
                    prepare: ({ type }) => ({ title: type === "image" ? "Still" : "Clip" }),
                  },
                },
              ],
              validation: (rule) => rule.required().min(1).max(3),
            }),
            defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
            defineField({
              name: "testName",
              title: "A/B test",
              type: "string",
              description:
                'The test this clip shows, e.g. Bestseller badge. When set, the clip plays once each time it is centred and holds on its last frame (the design), and a pill above the filmstrip reads "A/B test – <name>" with a replay button.',
            }),
            defineField({
              name: "label",
              title: "Pill label",
              type: "string",
              description:
                'Optional. Names this clip in the pill above the filmstrip while it is centred, e.g. "Prototype – Shop the Look". The clip loops as usual. An A/B test name takes its place when both are set.',
            }),
            defineField({
              name: "excerpt",
              title: "Excerpt",
              type: "text",
              rows: 2,
              description:
                "Optional. One or two short sentences shown under the pill while this clip is centred, e.g. what the prototype or the test does.",
              validation: (rule) => rule.max(140),
            }),
          ],
          preview: {
            select: { phones: "phones", testName: "testName", label: "label" },
            prepare: ({ phones, testName, label }) => ({
              title: testName
                ? `A/B test – ${testName}`
                : label || `Phones (${Array.isArray(phones) ? phones.length : 0})`,
            }),
          },
        },
        {
          type: "object",
          name: "galleryApp",
          title: "Live app",
          description:
            "A live app the visitor can use, e.g. the Maurten app in a phone with a Watch beside it. Laptops get the page at URL in the card. Phones get the fallback clip with a Try the app button that opens App URL full screen.",
          fields: [
            defineField({
              name: "url",
              title: "URL",
              type: "url",
              description: "The page shown in the card on a laptop, drawn for a 16:10 box, e.g. https://maurten-web.vercel.app/?embed=1",
              validation: (rule) => rule.required().uri({ scheme: ["https", "http"] }),
            }),
            defineField({
              name: "appUrl",
              title: "App URL",
              type: "url",
              description: "What Try the app opens full screen on a phone. Leave empty to use the URL's site root.",
              validation: (rule) => rule.uri({ scheme: ["https", "http"] }),
            }),
            defineField({
              name: "video",
              title: "Fallback clip",
              type: "file",
              options: { accept: "video/*" },
              description: "Loops in the card on phones (and on a laptop until the app has loaded). 16:10.",
            }),
            defineField({
              name: "poster",
              title: "Poster",
              type: "image",
              description: "A still of the app, for the filmstrip and while the card loads.",
            }),
            defineField({ name: "frame", title: "Background", type: "mediaFrame" }),
            defineField({
              name: "label",
              title: "Pill label",
              type: "string",
              description: 'Optional. Names the card in the pill above the filmstrip, e.g. "Try it – phone and Watch".',
            }),
            defineField({
              name: "excerpt",
              title: "Excerpt",
              type: "text",
              rows: 2,
              description: "Optional. One or two short sentences shown under the pill while the card is centred.",
              validation: (rule) => rule.max(140),
            }),
          ],
          preview: {
            select: { label: "label", media: "poster" },
            prepare: ({ label, media }) => ({ title: label || "Live app", media }),
          },
        },
      ],
    }),
    defineField({
      name: "chapters",
      title: "Chapters",
      description:
        "The case study. One chapter = a title lane, a reading lane and a media row with its caption. A project with chapters gets the chapter page (hero + chapters + next project); without them it keeps the gallery page. The first gallery item is still the hero's landing media.",
      type: "array",
      of: [
        {
          type: "object",
          name: "chapter",
          title: "Chapter",
          fields: [
            defineField({
              name: "title",
              title: "Title",
              type: "string",
              description:
                'A written title, e.g. "Every test had been off since 1 July". Numbers go inside the sentence.',
              validation: (rule) => rule.required(),
            }),
            chapterTextField,
            chapterMediaField,
            chapterCaptionField,
            defineField({
              name: "layout",
              title: "Layout",
              type: "string",
              description:
                "Laptop only (mobile is one column: title, text, media, caption). Full: media across all 12 columns under the text. Wide left / wide right: media on 7 columns under the text, left or right. Beside: text on the left and media on the right (or mirrored), on one row.",
              options: {
                list: [
                  { title: "Full (12 cols)", value: "full" },
                  { title: "Wide left (1-7)", value: "wide-left" },
                  { title: "Wide right (6-12)", value: "wide-right" },
                  { title: "Beside (text + media on one row)", value: "beside" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
              initialValue: "full",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "side",
              title: "Media side",
              type: "string",
              description: "Beside only: which side the media sits on (laptop).",
              options: {
                list: [
                  { title: "Left", value: "left" },
                  { title: "Right", value: "right" },
                ],
                layout: "radio",
                direction: "horizontal",
              },
              initialValue: "right",
              hidden: ({ parent }) => parent?.layout !== "beside",
            }),
          ],
          preview: {
            select: { title: "title", layout: "layout", side: "side", media: "media.image" },
            prepare({ title, layout, side, media }) {
              const place =
                layout === "beside" ? `beside · ${side ?? "right"}` : (layout ?? "full");
              return { title: title || "Chapter", subtitle: place, media };
            },
          },
        },
        {
          type: "object",
          name: "testSwitcher",
          title: "Test switcher",
          description:
            "One view for several A/B tests: the tests stack as pills in the title lane, the selected test's text sits in the reading lane and its media below.",
          fields: [
            defineField({
              name: "title",
              title: "Section title",
              type: "string",
              description: "Optional heading above the switcher.",
            }),
            defineField({
              name: "tests",
              title: "Tests",
              type: "array",
              validation: (rule) => rule.min(2),
              of: [
                {
                  type: "object",
                  name: "abTest",
                  title: "Test",
                  fields: [
                    defineField({
                      name: "label",
                      title: "Pill label",
                      type: "string",
                      description: 'Short, e.g. "Bestseller badge".',
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: "title",
                      title: "Title",
                      type: "string",
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: "status",
                      title: "Status",
                      type: "string",
                      description: 'One line, e.g. "Live since 20 Oct · final read 3 Nov".',
                    }),
                    chapterTextField,
                    defineField({
                      name: "hypothesis",
                      title: "Hypothesis",
                      type: "text",
                      rows: 3,
                      description: "What we believed would happen, in one or two sentences.",
                    }),
                    defineField({
                      name: "metric",
                      title: "Primary metric",
                      type: "string",
                      description: 'e.g. "Add to cart rate (GrowthBook)".',
                    }),
                    defineField({
                      name: "result",
                      title: "Result",
                      type: "text",
                      rows: 3,
                      description:
                        "The real numbers: control → variant, lift, chance to beat control.",
                    }),
                    defineField({
                      name: "decision",
                      title: "Decision",
                      type: "string",
                      description: "Ship, kill, iterate or still running, with the date.",
                    }),
                    abTestMediaField,
                    chapterCaptionField,
                  ],
                  preview: {
                    select: { title: "label", subtitle: "status", media: "media.image" },
                  },
                },
              ],
            }),
          ],
          preview: {
            select: { title: "title", tests: "tests" },
            prepare({ title, tests }) {
              const n = Array.isArray(tests) ? tests.length : 0;
              return { title: title || "Test switcher", subtitle: `${n} tests` };
            },
          },
        },
      ],
    }),
    // Deprecated — to be removed once content is migrated to `gallery`
    defineField({
      name: "images",
      title: "Gallery Images (Deprecated)",
      type: "array",
      of: [{ type: "image", options: { hotspot: true } }],
      hidden: true,
    }),
    defineField({
      name: "videos",
      title: "Videos (Deprecated)",
      type: "array",
      of: [{ type: "file", options: { accept: "video/*" } }],
      hidden: true,
    }),
    defineField({
      name: "order",
      title: "Display Order",
      type: "number",
    }),
    defineField({
      name: "seo",
      title: "SEO",
      type: "object",
      description:
        "Overrides for search engines and social sharing. If empty, falls back to the project title, short description and cover media.",
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({
          name: "title",
          title: "SEO Title",
          type: "string",
          description: "Defaults to the project title. Keep under 60 characters.",
          validation: (rule) => rule.max(60),
        }),
        defineField({
          name: "description",
          title: "SEO Description",
          type: "text",
          rows: 3,
          description: "Defaults to the project short description. Keep under 160 characters.",
          validation: (rule) => rule.max(160),
        }),
        defineField({
          name: "ogImage",
          title: "Open Graph Image",
          type: "image",
          description: "Optional. If empty, the auto-generated OG image is used.",
          options: { hotspot: true },
        }),
        defineField({
          name: "noIndex",
          title: "Hide from search engines",
          type: "boolean",
          description: "If enabled, the page is excluded via robots meta tag.",
          initialValue: false,
        }),
      ],
    }),
  ],
  orderings: [
    {
      title: "Display Order",
      name: "orderAsc",
      by: [{ field: "order", direction: "asc" }],
    },
  ],
  preview: {
    select: { title: "title", media: "coverMedia.image" },
  },
});
