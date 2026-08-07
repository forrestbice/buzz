import assert from "node:assert/strict";
import test from "node:test";

import { setKeybindingProfileId } from "./keybindings/preference.ts";
import {
  getPlatformKeysById,
  getShortcutsByCategory,
} from "./keyboard-shortcuts.ts";

test("getShortcutsByCategory includes profile-owned browse-channels", () => {
  setKeybindingProfileId("slack");
  const navigation = getShortcutsByCategory("slack").get("Navigation") ?? [];
  const browse = navigation.find((row) => row.id === "browse-channels");
  assert.ok(browse);
  assert.equal(browse.keys, "⇧⌘L");

  setKeybindingProfileId("buzz");
  const buzzNav = getShortcutsByCategory("buzz").get("Navigation") ?? [];
  const buzzBrowse = buzzNav.find((row) => row.id === "browse-channels");
  assert.ok(buzzBrowse);
  assert.equal(buzzBrowse.keys, "⇧⌘O");
});

test("getShortcutsByCategory always includes universal zoom shortcuts", () => {
  const zoom = getShortcutsByCategory("buzz").get("Zoom") ?? [];
  assert.ok(zoom.some((row) => row.id === "zoom-in"));
  assert.ok(zoom.some((row) => row.id === "zoom-reset"));
});

test("Slack catalog lists ⌘T jump alias with a distinct catalog id", () => {
  const navigation = getShortcutsByCategory("slack").get("Navigation") ?? [];
  assert.ok(navigation.some((row) => row.id === "jump-to-conversation-t"));
  assert.ok(navigation.some((row) => row.id === "jump-to-conversation"));
});

test("getPlatformKeysById prefers the active profile binding", async () => {
  const { isMacPlatform } = await import("./platform.ts");
  setKeybindingProfileId("slack");
  assert.equal(
    getPlatformKeysById("browse-channels"),
    isMacPlatform() ? "⇧⌘L" : "Shift+Ctrl+L",
  );

  setKeybindingProfileId("buzz");
  assert.equal(
    getPlatformKeysById("browse-channels"),
    isMacPlatform() ? "⇧⌘O" : "Shift+Ctrl+O",
  );
});
