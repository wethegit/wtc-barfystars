import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement, StrictMode } from "react";
import { renderToString } from "react-dom/server";

const require = createRequire(import.meta.url);

test("ESM and CommonJS entry points import without browser globals", async () => {
  assert.equal(typeof window, "undefined");
  assert.equal(typeof document, "undefined");
  assert.equal(typeof requestAnimationFrame, "undefined");

  for (const name of ["wtc-barfystars", "wtc-barfystars/react"]) {
    assert.equal(typeof (await import(name)).default, name.endsWith("/react") ? "object" : "function");
    assert.equal(typeof require(name).default, name.endsWith("/react") ? "object" : "function");
  }
});

test("standalone entry does not require React", () => {
  const result = spawnSync(process.execPath, ["-e", `
    const Module = require("node:module");
    const load = Module._load;
    Module._load = function (name, ...args) {
      if (name === "react" || name.startsWith("react/")) throw new Error("React is optional");
      return load.call(this, name, ...args);
    };
    const Emitter = require("wtc-barfystars").default;
    if (typeof Emitter !== "function") process.exit(1);
  `], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
});

test("both React formats preserve the client directive", () => {
  for (const file of ["index.js", "index.mjs"]) {
    const source = readFileSync(new URL(`../dist/react/${file}`, import.meta.url), "utf8");
    assert.match(source, /^["']use client["'];/);
  }
});

test("UMD build is standalone and safe to load without browser APIs", () => {
  const context = {};
  runInNewContext(readFileSync(new URL("../dist/wtc-barfystars.umd.js", import.meta.url), "utf8"), context);
  assert.equal(typeof context.wtcBarfystars.default, "function");
  assert.equal(context.wtcBarfystars.ACTIONS.CLICK, 1);
});

test("React SSR preserves props and adds no inline styling", async () => {
  for (const api of [await import("wtc-barfystars/react"), require("wtc-barfystars/react")]) {
    for (const enabled of [true, false]) {
      const html = renderToString(createElement(StrictMode, null,
        createElement(api.BarfyStars, {
          as: "button",
          type: "button",
          className: "celebration",
          enabled,
          options: { action: "click", additionalClasses: "sparkles" },
        }, "Celebrate")));
      assert.match(html, /<button type="button" class="barfystars-target celebration">/);
      assert.match(html, /Celebrate<span aria-hidden="true" class="barfystars barfystars-layer sparkles"><\/span>/);
      assert.doesNotMatch(html, /style=/);
    }

    const styled = renderToString(createElement(api.BarfyStars, {
      style: { position: "fixed", bottom: 0 },
    }));
    assert.match(styled, /style="position:fixed;bottom:0"/);

    function HookExample() {
      const { ref, containerRef, barf, element } = api.useBarfyStars();
      assert.equal(element, null);
      assert.equal(barf(), undefined);
      return createElement("div", null,
        createElement("button", { ref }, "Hook"),
        createElement("span", { ref: containerRef }));
    }
    assert.equal(renderToString(createElement(HookExample)), "<div><button>Hook</button><span></span></div>");
  }
});

test("standalone emitters share FPS monitoring and clean up idempotently", () => {
  const { default: Emitter, ACTIONS } = require("wtc-barfystars");
  const frames = new Map();
  let frameId = 0;
  globalThis.requestAnimationFrame = (callback) => {
    frames.set(++frameId, callback);
    return frameId;
  };
  globalThis.cancelAnimationFrame = (id) => frames.delete(id);
  globalThis.document = {
    createElement: () => ({
      style: {},
      removed: false,
      remove() { this.removed = true; },
    }),
  };
  const target = () => {
    const listeners = new Map();
    return {
      dataset: {},
      listeners,
      addEventListener: (name, listener) => listeners.set(name, listener),
      removeEventListener: (name, listener) => {
        if (listeners.get(name) === listener) listeners.delete(name);
      },
    };
  };
  const flush = () => {
    const current = [...frames.values()];
    frames.clear();
    current.forEach((callback) => callback(16));
  };

  try {
    const firstTarget = target();
    const secondTarget = target();
    const mountedParticles = [];
    const first = new Emitter(firstTarget, {
      action: "click",
      numParticles: 2,
      particleContainer: { appendChild: (particle) => mountedParticles.push(particle) },
    });
    const second = new Emitter(secondTarget, { action: "hover", particleContainer: {} });
    assert.equal(first.action, ACTIONS.CLICK);
    assert.equal(second.action, ACTIONS.HOVER);
    assert.equal(frames.size, 1);
    first.barf();
    assert.equal(first.particles.length, 2);
    assert.equal(mountedParticles.length, 2);
    assert.match(mountedParticles[0].style.transform, /translate\(/);
    first.destroy();
    first.destroy();
    assert.equal(first.particles.length, 0);
    assert.ok(mountedParticles.every((particle) => particle.removed));
    assert.equal(firstTarget.listeners.size, 0);
    flush();
    assert.equal(frames.size, 1);
    second.destroy();
    assert.equal(secondTarget.listeners.size, 0);
    flush();
    assert.equal(frames.size, 0);

    const third = new Emitter(target(), { action: false, particleContainer: {} });
    flush();
    assert.equal(frames.size, 1);
    third.destroy();
    flush();
    assert.equal(frames.size, 0);
  } finally {
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
    delete globalThis.document;
  }
});
