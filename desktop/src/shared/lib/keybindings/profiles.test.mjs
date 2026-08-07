import assert from "node:assert/strict";
import test from "node:test";

import {
  chordsForAction,
  getKeybindingProfile,
  listKeybindingProfiles,
  registerKeybindingProfile,
} from "./profiles.ts";

test("built-in profiles include Buzz and Slack", () => {
  const ids = listKeybindingProfiles().map((profile) => profile.id);
  assert.ok(ids.includes("buzz"));
  assert.ok(ids.includes("slack"));
});

test("getKeybindingProfile falls back to Buzz for unknown ids", () => {
  assert.equal(getKeybindingProfile("not-a-real-profile").id, "buzz");
});

test("Slack profile binds jump-to-conversation on both K and T", () => {
  const chords = chordsForAction("slack", "jump-to-conversation");
  const keys = chords.map((chord) => chord.key).sort();
  assert.deepEqual(keys, ["k", "t"]);
  assert.ok(chords.every((chord) => chord.mod === true));
});

test("Buzz profile keeps browse-channels on Shift+O, Slack prefers Shift+L", () => {
  const buzz = chordsForAction("buzz", "browse-channels");
  const slack = chordsForAction("slack", "browse-channels");
  assert.deepEqual(
    buzz.map((chord) => chord.key),
    ["o"],
  );
  assert.ok(buzz[0]?.shift);
  assert.ok(slack.some((chord) => chord.key === "l" && chord.shift));
});

test("Slack profile exposes channel-step and formatting actions Buzz does not", () => {
  assert.ok(chordsForAction("slack", "next-channel").length > 0);
  assert.ok(chordsForAction("slack", "format-inline-code").length > 0);
  assert.equal(chordsForAction("buzz", "next-channel").length, 0);
  assert.equal(chordsForAction("buzz", "format-inline-code").length, 0);
});

test("registerKeybindingProfile makes a custom set discoverable", () => {
  const id = `test-profile-${Date.now()}`;
  registerKeybindingProfile({
    id,
    label: "Test",
    description: "Ephemeral test profile",
    bindings: [
      {
        action: "go-home",
        label: "Home",
        description: "Home",
        category: "Navigation",
        keys: "⌘H",
        keysWindows: "Ctrl+H",
        chords: [{ key: "h", mod: true }],
      },
    ],
  });
  assert.ok(listKeybindingProfiles().some((profile) => profile.id === id));
  assert.equal(getKeybindingProfile(id).id, id);
  assert.deepEqual(chordsForAction(id, "go-home"), [{ key: "h", mod: true }]);
});
