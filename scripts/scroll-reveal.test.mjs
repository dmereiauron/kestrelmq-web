import assert from "node:assert/strict";
import { test } from "node:test";
import { build } from "esbuild";

const bundle = await build({ entryPoints: ["apps/web/src/lib/scroll-reveal.ts"], bundle: true, write: false, platform: "node", format: "esm" });
const { observeScrollReveal } = await import(`data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`);

function environment({ reduced = false } = {}) {
  const originals = Object.fromEntries(["window", "document", "Element", "IntersectionObserver"].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
  const preference = Object.assign(new EventTarget(), { matches: reduced });
  const document = Object.assign(new EventTarget(), { hidden: false });
  const observers = [];
  class Observer {
    observed = new Set();
    constructor(callback) { this.callback = callback; observers.push(this); }
    observe(element) { this.observed.add(element); }
    unobserve(element) { this.observed.delete(element); }
    disconnect() { this.observed.clear(); }
    enter(element) { this.callback([{ target: element, isIntersecting: true }]); }
  }
  class Block {
    constructor(top) { this.top = top; this.animations = []; }
    getBoundingClientRect() { return { top: this.top }; }
    animate() {
      let resolve;
      const animation = {
        playState: "running", currentTime: null, cancelled: false, plays: 0,
        finished: new Promise(done => { resolve = done; }),
        pause() { this.playState = "paused"; },
        play() { this.playState = "running"; this.plays++; },
        cancel() { this.cancelled = true; this.playState = "idle"; },
        complete() { resolve(); },
      };
      this.animations.push(animation);
      return animation;
    }
  }
  Object.assign(globalThis, { window: { innerHeight: 800, matchMedia: () => preference, IntersectionObserver: Observer }, document, Element: Block, IntersectionObserver: Observer });
  return {
    Block, observers, preference, document,
    restore() { for (const [key, descriptor] of Object.entries(originals)) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete globalThis[key]; } },
  };
}

test("scroll reveal leaves visible content alone and reveals offscreen cards independently once", async () => {
  const env = environment();
  try {
    const visible = new env.Block(100), first = new env.Block(900), second = new env.Block(1400);
    const cleanup = observeScrollReveal([visible, first, second]);
    const observer = env.observers[0];
    assert.equal(visible.animations.length, 0, "visible SSR content must never flash back to transparent");
    assert.equal(first.animations[0].playState, "paused");
    assert.equal(first.animations[0].currentTime, 0);
    observer.enter(first);
    assert.equal(first.animations[0].plays, 1);
    assert.equal(second.animations[0].playState, "paused", "later cards must wait for their own intersection");
    assert.equal(observer.observed.has(first), false);
    observer.enter(first);
    assert.equal(first.animations[0].plays, 1);
    first.animations[0].complete();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(first.animations[0].cancelled, true, "finished animations must release fill and transforms");
    cleanup();
    assert.equal(second.animations[0].cancelled, true, "cleanup must restore unrevealed content");
  } finally { env.restore(); }
});

test("reduced motion and a hidden tab restore all pending reveal content", () => {
  for (const event of ["preference", "visibility"]) {
    const env = environment();
    try {
      const card = new env.Block(1000);
      const cleanup = observeScrollReveal([card]);
      if (event === "preference") { env.preference.matches = true; env.preference.dispatchEvent(new Event("change")); }
      else { env.document.hidden = true; env.document.dispatchEvent(new Event("visibilitychange")); }
      assert.equal(card.animations[0].cancelled, true);
      assert.equal(env.observers[0].observed.size, 0);
      cleanup();
    } finally { env.restore(); }
  }
  const env = environment({ reduced: true });
  try {
    const card = new env.Block(1000);
    observeScrollReveal([card])();
    assert.equal(card.animations.length, 0);
    assert.equal(env.observers.length, 0);
  } finally { env.restore(); }
});
