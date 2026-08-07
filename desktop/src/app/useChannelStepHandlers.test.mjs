import assert from "node:assert/strict";
import test from "node:test";

import { stepChannelId } from "./useChannelStepHandlers.ts";

function channels(...ids) {
  return ids.map((id) => ({ id }));
}

test("stepChannelId wraps through the sidebar list", () => {
  const list = channels("a", "b", "c");
  assert.equal(stepChannelId(list, "a", 1), "b");
  assert.equal(stepChannelId(list, "c", 1), "a");
  assert.equal(stepChannelId(list, "a", -1), "c");
});

test("stepChannelId starts from the ends when there is no active channel", () => {
  const list = channels("a", "b", "c");
  assert.equal(stepChannelId(list, null, 1), "a");
  assert.equal(stepChannelId(list, null, -1), "c");
});

test("stepChannelId returns null for an empty list", () => {
  assert.equal(stepChannelId([], "a", 1), null);
});

test("stepChannelId restricts to unread ids when provided", () => {
  const list = channels("a", "b", "c", "d");
  const unread = new Set(["b", "d"]);
  assert.equal(stepChannelId(list, "b", 1, unread), "d");
  assert.equal(stepChannelId(list, "d", 1, unread), "b");
  assert.equal(stepChannelId(list, "a", 1, unread), "b");
});

test("stepChannelId returns null when only the active channel is unread", () => {
  const list = channels("a", "b");
  assert.equal(stepChannelId(list, "a", 1, new Set(["a"])), null);
});
