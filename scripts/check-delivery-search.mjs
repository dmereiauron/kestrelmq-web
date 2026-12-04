// Run with node scripts/check-delivery-search.mjs; uses the existing TypeScript compiler, no test framework.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function moduleUrl(path, replacements = {}) {
  let js = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  for (const [from, to] of Object.entries(replacements)) js = js.replaceAll(`"${from}"`, JSON.stringify(to));
  return `data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
}
const { deliveryIdFromParams, deliveryUrl } = await import(moduleUrl('../apps/dashboard/src/lib/delivery-url.ts'));
const id = '9bafef5c-41d2-4e07-b8a1-7c2d9e3f1a44';
assert.equal(deliveryIdFromParams(new URLSearchParams(`deliveryId=${id}`)), id);
for (const query of ['', 'deliveryId=bad', `deliveryId=${id}&deliveryId=${id}`, 'deliveryId=javascript:alert(1)']) {
  assert.equal(deliveryIdFromParams(new URLSearchParams(query)), null);
}
assert.equal(deliveryUrl(new URLSearchParams('demo=1&tab=all'), id), `/dashboard/deliveries?demo=1&tab=all&deliveryId=${id}`);
assert.equal(deliveryUrl(new URLSearchParams(`demo=1&deliveryId=${id}`), null), '/dashboard/deliveries?demo=1');
assert.equal(deliveryUrl(new URLSearchParams(), null), '/dashboard/deliveries');

const { createKestrelSdkClient } = await import(moduleUrl('../packages/api-client/src/index.ts', {
  '@kestrelmq/sdk': import.meta.resolve('@kestrelmq/sdk'),
  './deployment': moduleUrl('../packages/api-client/src/deployment.ts'),
  './cloud-state': moduleUrl('../packages/api-client/src/cloud-state.ts'),
}));
const client = createKestrelSdkClient(undefined, { demoMode: true });
const page = await client.deliveries.list();
assert.ok(page.data.length);
assert.ok((await client.deliveries.list({ q: 'orderId' })).data.length);
assert.equal((await client.deliveries.list({ q: 'ORDERID' })).data.length, 0);
assert.equal((await client.deliveries.list({ q: id.toUpperCase() })).data[0].id, id);
assert.ok((await client.deliveries.list({ q: 'demo-event-1' })).data.some((d) => d.id === id));
assert.ok((await client.deliveries.list({ q: 'ORDER.' })).data.length);
assert.ok((await client.deliveries.list({ q: 'retrying' })).data.every((d) => d.status === 'RETRYING'));
for (const q of ['', '   ', 'x'.repeat(256)]) await assert.rejects(client.deliveries.list({ q }));
const literal = "%_\\' OR 1=1 --";
const sent = await client.events.send({ event: `literal.${literal}`, payload: { 'Dot.Key': null }, idempotencyKey: 'Exact-Demo-Key' });
for (const q of [literal, sent.eventId, sent.deliveryIds[0], 'Dot.Key', 'Exact-Demo-Key']) {
  const found = await client.deliveries.list({ q });
  assert.ok(found.data.some((d) => d.eventId === sent.eventId));
  assert.ok(found.data.every((d) => !('payload' in d.event) && !('idempotencyKey' in d.event)));
}
assert.equal((await client.deliveries.list({ q: 'exact-demo-key' })).data.length, 0);
assert.equal((await client.deliveries.list({ q: 'Dot.Key', status: 'FAILED' })).data.length, 0);
console.log('KAN-11 URL and demo search assertions passed');
