import { hasPrimaryShortcutModifier } from "@/shared/lib/platform";

import type { KeybindingChord } from "./types";

/**
 * Whether `event` matches a profile chord.
 *
 * Primary modifier (`mod`) is Meta on macOS and Ctrl elsewhere — same rule as
 * the rest of the desktop app.
 */
export function matchesChord(
  event: Pick<
    KeyboardEvent,
    "altKey" | "ctrlKey" | "key" | "metaKey" | "shiftKey"
  >,
  chord: KeybindingChord,
): boolean {
  if (event.key.toLowerCase() !== chord.key.toLowerCase()) {
    return false;
  }

  const wantsMod = chord.mod === true;
  const wantsAlt = chord.alt === true;
  const wantsShift = chord.shift === true;
  const wantsCtrl = chord.ctrl === true;
  const hasMod = hasPrimaryShortcutModifier(event);

  if (wantsMod !== hasMod) {
    return false;
  }
  if (wantsAlt !== event.altKey) {
    return false;
  }
  if (wantsShift !== event.shiftKey) {
    return false;
  }
  if (wantsCtrl && !event.ctrlKey) {
    return false;
  }
  // On macOS, plain ⌘ chords must not also require Control.
  if (wantsMod && !wantsCtrl && event.metaKey && event.ctrlKey) {
    return false;
  }

  return true;
}
