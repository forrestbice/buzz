import assert from "node:assert/strict";
import test from "node:test";

const values = new Map();
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
};

const preference = await import("./preference.ts");

const STORAGE_KEY = "buzz.keybindings.profile";

test("defaults to Slack when nothing is stored", () => {
  assert.equal(preference.DEFAULT_KEYBINDING_PROFILE, "slack");
  assert.equal(preference.getKeybindingProfileId(), "slack");
});

test("persists a known profile id", () => {
  preference.setKeybindingProfileId("buzz");
  assert.equal(preference.getKeybindingProfileId(), "buzz");
  assert.equal(values.get(STORAGE_KEY), "buzz");

  preference.setKeybindingProfileId("slack");
  assert.equal(preference.getKeybindingProfileId(), "slack");
  assert.equal(values.get(STORAGE_KEY), "slack");
});

test("ignores unknown profile ids", () => {
  preference.setKeybindingProfileId("slack");
  preference.setKeybindingProfileId("not-a-profile");
  assert.equal(preference.getKeybindingProfileId(), "slack");
  assert.equal(values.get(STORAGE_KEY), "slack");
});
