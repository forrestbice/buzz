import assert from "node:assert/strict";
import test from "node:test";

import { matchesChord } from "./matchChord.ts";

function event(partial) {
  return {
    altKey: false,
    ctrlKey: false,
    key: "k",
    metaKey: false,
    shiftKey: false,
    ...partial,
  };
}

function withNavigatorPlatform(platform, run) {
  const previous = globalThis.navigator;
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      platform,
      userAgent: platform.includes("Mac") ? "Macintosh" : "Linux x86_64",
    },
  });
  try {
    return run();
  } finally {
    if (previous === undefined) {
      Reflect.deleteProperty(globalThis, "navigator");
    } else {
      Object.defineProperty(globalThis, "navigator", {
        configurable: true,
        value: previous,
      });
    }
  }
}

test("matchesChord: on Linux/Windows, primary mod is Ctrl without Meta", () => {
  withNavigatorPlatform("Linux x86_64", () => {
    assert.equal(
      matchesChord(event({ key: "k", ctrlKey: true }), { key: "k", mod: true }),
      true,
    );
    assert.equal(
      matchesChord(event({ key: "k", metaKey: true }), { key: "k", mod: true }),
      false,
    );
    assert.equal(
      matchesChord(event({ key: "k", ctrlKey: true, metaKey: true }), {
        key: "k",
        mod: true,
      }),
      false,
    );
  });
});

test("matchesChord: requires exact shift/alt presence", () => {
  withNavigatorPlatform("Linux x86_64", () => {
    assert.equal(
      matchesChord(event({ key: "l", ctrlKey: true, shiftKey: true }), {
        key: "l",
        mod: true,
        shift: true,
      }),
      true,
    );
    assert.equal(
      matchesChord(event({ key: "l", ctrlKey: true }), {
        key: "l",
        mod: true,
        shift: true,
      }),
      false,
    );
    assert.equal(
      matchesChord(event({ key: "ArrowUp", altKey: true }), {
        key: "arrowup",
        alt: true,
      }),
      true,
    );
    assert.equal(
      matchesChord(event({ key: "ArrowUp", altKey: true, shiftKey: true }), {
        key: "arrowup",
        alt: true,
      }),
      false,
    );
  });
});

test("matchesChord: key matching is case-insensitive", () => {
  withNavigatorPlatform("Linux x86_64", () => {
    assert.equal(
      matchesChord(event({ key: "K", ctrlKey: true }), { key: "k", mod: true }),
      true,
    );
  });
});

test("matchesChord: rejects wrong key", () => {
  withNavigatorPlatform("Linux x86_64", () => {
    assert.equal(
      matchesChord(event({ key: "t", ctrlKey: true }), { key: "k", mod: true }),
      false,
    );
  });
});

test("matchesChord: on macOS, primary mod is Meta without Ctrl", () => {
  withNavigatorPlatform("MacIntel", () => {
    assert.equal(
      matchesChord(event({ key: "k", metaKey: true }), { key: "k", mod: true }),
      true,
    );
    assert.equal(
      matchesChord(event({ key: "k", ctrlKey: true }), { key: "k", mod: true }),
      false,
    );
    assert.equal(
      matchesChord(event({ key: "k", metaKey: true, ctrlKey: true }), {
        key: "k",
        mod: true,
      }),
      false,
    );
  });
});
