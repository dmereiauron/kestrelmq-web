import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { test } from "node:test";

const root = new URL("../apps/web/content/docs/", import.meta.url);
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((e) => e.isDirectory() ? files(new URL(`${e.name}/`, dir)) : new URL(e.name, dir)))).flat();
}
const paths = await files(root);
test("docs navigation points to existing content and JSON examples parse", async () => {
  for (const path of paths) {
    const text = await readFile(path, "utf8");
    if (path.pathname.endsWith("meta.json")) {
      for (const page of JSON.parse(text).pages) {
        const dir = new URL("./", path);
        const exists = await stat(new URL(`${page}.mdx`, dir)).catch(() => stat(new URL(page, dir)));
        assert.ok(exists, `${path}: ${page}`);
      }
    }
    if (path.pathname.endsWith(".mdx")) {
      for (const match of text.matchAll(/```json[^\n]*\n([\s\S]*?)```/g)) {
        assert.doesNotThrow(() => JSON.parse(match[1]), `${path}: malformed JSON example`);
      }
    }
  }
});
test("first-delivery walkthrough creates an integration and rule before emission", async () => {
  const text = await readFile(new URL("getting-started/quickstart.mdx", root), "utf8");
  assert.ok(text.indexOf('/v1/integrations') < text.indexOf('## 3. Send an event'));
  assert.ok(text.indexOf('/v1/rules') < text.indexOf('## 3. Send an event'));
  assert.ok(text.includes('## 4. Inspect the delivery'));
});
