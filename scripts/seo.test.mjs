import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";
const source = await build({ entryPoints: ["apps/web/src/lib/site-url.ts"], bundle: true, write: false, platform: "node", format: "esm" });
const { resolvePublicSiteUrl, markdownCanonicalPath } = await import(`data:text/javascript;base64,${Buffer.from(source.outputFiles[0].text).toString("base64")}`);

test("canonical origin cannot leak local, preview or malformed configuration", () => {
  for (const value of [undefined, "bad url", "http://kestrelmq.dev", "https://localhost", "https://preview.vercel.app", "https://kestrelmq.dev.evil.example", "https://user:pass@kestrelmq.dev", "https://kestrelmq.dev:444", "https://kestrelmq.dev/docs", "https://kestrelmq.dev?preview=1"]) {
    assert.equal(resolvePublicSiteUrl(value), "https://kestrelmq.dev");
  }
  assert.equal(resolvePublicSiteUrl(" https://kestrelmq.dev/ "), "https://kestrelmq.dev");
});

test("Markdown aliases share the HTML canonical", () => {
  assert.equal(markdownCanonicalPath("/docs/index.md"), "/docs");
  assert.equal(markdownCanonicalPath("/docs/sdk/python-sdk.mdx"), "/docs/sdk/python-sdk");
  assert.equal(markdownCanonicalPath("/blog/example.md"), "/blog/example");
});

test("indexing-disabled sitemap and robots stay consistent", async () => {
  async function load(file) {
    const result = await build({ entryPoints: [file], bundle: true, write: false, platform: "node", format: "esm", plugins: [{
      name: "content-fixture", setup(builder) {
        builder.onResolve({ filter: /^@\/lib\/source$/ }, () => ({ path: "content-fixture", namespace: "fixture" }));
        builder.onLoad({ filter: /.*/, namespace: "fixture" }, () => ({ contents: 'export const source={getPages:()=>[{url:"/docs",data:{updated:"Updated 2026-12-07"}}]}; export const blogSource={getPages:()=>[{url:"/blog/example",data:{date:"2026-12-06"}}]};' }));
      },
    }] });
    return (await import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`)).default;
  }
  const sitemap = await load("apps/web/src/app/sitemap.ts");
  const robots = await load("apps/web/src/app/robots.ts");
  const previous = process.env.DISABLE_INDEXING;
  try {
    process.env.DISABLE_INDEXING = "true";
    assert.deepEqual(sitemap(), []);
    assert.equal(robots().sitemap, undefined);
    process.env.DISABLE_INDEXING = "false";
    assert.equal(robots().sitemap, "https://kestrelmq.dev/sitemap.xml");
    assert.equal(sitemap().find((page) => page.url.endsWith("/docs")).lastModified, "2026-12-07");
    assert.equal(sitemap()[0].lastModified, undefined);
  } finally {
    if (previous === undefined) delete process.env.DISABLE_INDEXING;
    else process.env.DISABLE_INDEXING = previous;
  }
});
