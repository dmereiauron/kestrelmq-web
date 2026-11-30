import { defineConfig, defineDocs } from "fumadocs-mdx/config";
import { metaSchema, pageSchema } from "fumadocs-core/source/schema";
import { z } from "zod";

export const docs = defineDocs({
  dir: "content/docs",
  docs: {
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
