import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { resolve } from "node:path";
import { test } from "node:test";
import ts from "typescript";
import { build } from "esbuild";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createDefaultMetadata } from "next/dist/lib/metadata/default-metadata.js";
import { registerHooks } from "node:module";
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { url: new URL("../node_modules/next/dist/compiled/server-only/empty.js", import.meta.url).href, shortCircuit: true };
  return nextResolve(specifier, context);
} });
const { mergeMetadata, createSelectedMetadata } = await import("next/dist/lib/metadata/metadata-resolution-primitives.js");
import { createMetadataElements } from "next/dist/lib/metadata/metadata-elements.js";

// Evaluate the real metadata declarations independently of font/CSS build workers.
// Docs lookup supplies a minimal page fixture; Next's actual merger/renderer emits the tags.
async function metadataModule(file) {
  const text = await readFile(file, "utf8");
  const ast = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const names = new Set(["metadata", "indexingDisabled", "TITLE", "DESCRIPTION"]);
  const declarations = ast.statements.filter((node) =>
    ts.isVariableStatement(node) && node.declarationList.declarations.some((d) => names.has(d.name.getText(ast))) ||
    ts.isFunctionDeclaration(node) && node.name?.text === "generateMetadata"
  ).map((node) => node.getText(ast)).join("\n");
  const result = await build({ stdin: { contents: `
    import { PUBLIC_SITE_URL, getSiteUrl } from ${JSON.stringify(resolve("apps/web/src/lib/site-url.ts"))};
    const source = { getPage: (slug) => ({ url: slug?.length ? '/docs/' + slug.join('/') : '/docs', data: { title: 'Fixture', description: 'Fixture' } }) };
    const blogSource = source;
    function notFound() { throw new Error('Page not found'); }
    ${declarations}`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, platform: "node", format: "esm" });
  return import(`data:text/javascript;base64,${Buffer.from(result.outputFiles[0].text).toString("base64")}`);
}
const root = (await metadataModule("apps/web/src/app/layout.tsx")).metadata;
const dashboard = (await metadataModule("apps/dashboard/src/app/layout.tsx")).metadata;

test("Next metadata renderer emits canonical and stable icons on requested routes", async () => {
  const cases = [
    ["/", "apps/web/src/app/(marketing)/page.tsx", root, "https://kestrelmq.dev/"],
    ["/docs", "apps/web/src/app/docs/[[...slug]]/page.tsx", root, "https://kestrelmq.dev/docs"],
    ["/docs/sdk/python-sdk", "apps/web/src/app/docs/[[...slug]]/page.tsx", root, "https://kestrelmq.dev/docs/sdk/python-sdk"],
    ["/blog", "apps/web/src/app/(marketing)/blog/page.tsx", root, "https://kestrelmq.dev/blog"],
    ["/login", "apps/dashboard/src/app/(auth)/login/layout.tsx", dashboard, "https://app.kestrelmq.dev/login"],
  ];
  for (const [path, file, layout, expected] of cases) {
    const mod = await metadataModule(file);
    const page = mod.metadata ?? await mod.generateMetadata({ params: Promise.resolve({ slug: path.split('/').slice(2) }) });
    let resolved = createDefaultMetadata();
    for (const metadata of [layout, page]) {
      resolved = await mergeMetadata(path, Promise.resolve(path), {
        metadata, resolvedMetadata: resolved, staticFilesMetadata: {},
        titleTemplates: { title: null, twitter: null, openGraph: null },
        metadataContext: { trailingSlash: false, isStaticMetadataRouteFile: false },
        buildState: { warnings: new Set() }, leafSegmentStaticIcons: { icon: [], apple: [] },
      });
    }
    const tags = renderToStaticMarkup(React.createElement(React.Fragment, null, ...createMetadataElements(createSelectedMetadata(resolved))));
    const canonical = /<link rel="canonical" href="([^"]+)"/.exec(tags)?.[1];
    assert.equal(canonical?.replace(/\/$/, ''), expected.replace(/\/$/, ''), path);
    assert.ok(tags.includes('href="/favicon.ico"'), path);
    assert.ok(tags.includes('href="/icon.svg"'), path);
    assert.ok(tags.includes('href="/favicon-96.png"'), path);
    assert.ok(tags.includes('href="/apple-touch-icon.png"'), path);
    assert.ok(!/\/icon\?/.test(tags), path);
    if (path === "/login") assert.ok(tags.includes("noindex"));
    console.log(`${path}: ${canonical}; 4 static icon links`);
  }
});

test("both apps contain valid 32/48 PNG-backed ICO frames and no dynamic icon route", async () => {
  for (const app of ["web", "dashboard"]) {
    const ico = await readFile(`apps/${app}/public/favicon.ico`);
    assert.equal(ico.readUInt16LE(2), 1);
    assert.equal(ico.readUInt16LE(4), 2);
    for (const [index, size] of [32, 48].entries()) {
      const entry = 6 + index * 16;
      assert.equal(ico[entry], size);
      assert.equal(ico[entry + 1], size);
      const offset = ico.readUInt32LE(entry + 12);
      assert.equal(ico.subarray(offset + 1, offset + 4).toString(), "PNG");
    }
    await assert.rejects(access(`apps/${app}/src/app/icon.tsx`));
  }
});

test("OpenGraph generator returns a real 1200x630 PNG", async () => {
  const { createRequire } = await import("node:module");
  const sharp = (await import("sharp")).default;
  const result = await build({ entryPoints: ["apps/web/src/app/opengraph-image.tsx"], bundle: true, write: false, platform: "node", format: "cjs", external: ["next/og", "react", "react/jsx-runtime"] });
  const mod = { exports: {} };
  new Function("require", "module", "exports", result.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
  const response = mod.exports.default();
  const image = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
  assert.equal(image.format, "png");
  assert.equal(image.width, 1200);
  assert.equal(image.height, 630);
});
