/**
 * Extensible keybinding profile system.
 *
 * Profiles (Buzz, Slack, …) map named actions to one or more chords.
 * Runtime listeners resolve the active profile and dispatch the matching
 * action. New profiles register in {@link KEYBINDING_PROFILES} without
 * touching the listeners.
 */

export type KeybindingProfileId = string;

/** Named actions that chords can bind to. */
export type KeybindingActionId =
  | "jump-to-conversation"
  | "browse-channels"
  | "new-message"
  | "new-channel"
  | "go-home"
  | "toggle-members"
  | "start-or-leave-huddle"
  | "upload-file"
  | "prev-channel"
  | "next-channel"
  | "prev-unread-channel"
  | "next-unread-channel"
  | "global-search"
  // Formatting (composer) — handled in the editor keymap when Slack profile
  | "format-inline-code"
  | "format-code-block"
  | "format-quote"
  | "format-bullet-list"
  | "format-numbered-list";

export type KeybindingChord = {
  /** Lowercase `event.key` (e.g. "k", "arrowup", ",") or special "escape". */
  key: string;
  /** Primary shortcut modifier: Meta on macOS, Ctrl elsewhere. */
  mod?: boolean;
  shift?: boolean;
  alt?: boolean;
  /** When true, Ctrl must be down on macOS too (rare; unused today). */
  ctrl?: boolean;
};

export type KeybindingBinding = {
  action: KeybindingActionId;
  /**
   * Unique settings-catalog row id. Defaults to `action` when omitted.
   * Required when the same action appears more than once (e.g. ⌘K and ⌘T).
   */
  catalogId?: string;
  chords: KeybindingChord[];
  /** Settings catalog metadata */
  label: string;
  description: string;
  category: "Navigation" | "Messages" | "Formatting" | "Zoom";
  /** Preformatted display strings for the settings catalog */
  keys: string;
  keysWindows: string;
};

export type KeybindingProfile = {
  id: KeybindingProfileId;
  label: string;
  description: string;
  bindings: KeybindingBinding[];
};
