import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";

const postprocess = {
  includeProcessedMarkdown: {
    output: "string" as const,
    filterElement: (node: { type: string; name?: string | null }) =>
      node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement"
        ? ("children-only" as const)
        : true,
  },
};

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
    postprocess,
    schema: pageSchema.extend({
      updated: z.string().optional(),
      readTime: z.string().optional(),
      badge: z.string().optional(),
      accent: z.enum(["amber", "cyan"]).optional(),
    }),
  },
  meta: {
    schema: metaSchema,
  },
});

export const blog = defineDocs({
  dir: "content/blog",
  docs: {
    postprocess,
    schema: pageSchema.extend({
      date: z.string(),
      updated: z.string().optional(),
      author: z.string().default("KestrelMQ Engineering"),
      tags: z.array(z.string()).default([]),
      faq: z
        .array(z.object({ question: z.string(), answer: z.string() }))
        .default([]),
    }),
  },
  meta: {
    schema: metaSchema,
  },
});

export default defineConfig({
  mdxOptions: {
    rehypeCodeOptions: {
      themes: {
        light: "github-dark-default",
        dark: "github-dark-default",
      },
    },
  },
});
