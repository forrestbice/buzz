import type {
  KeybindingActionId,
  KeybindingBinding,
  KeybindingChord,
  KeybindingProfile,
  KeybindingProfileId,
} from "./types";

const NAV = "Navigation" as const;
const FMT = "Formatting" as const;

function binding(
  action: KeybindingActionId,
  partial: Omit<KeybindingBinding, "action">,
): KeybindingBinding {
  return { action, ...partial };
}

/** Shared across profiles — unchanged Buzz/OS chords. */
const SHARED_CORE: KeybindingBinding[] = [
  binding("go-home", {
    label: "Home",
    description: "Navigate to the home feed",
    category: NAV,
    keys: "⇧⌘A",
    keysWindows: "Shift+Ctrl+A",
    chords: [{ key: "a", mod: true, shift: true }],
  }),
  binding("new-channel", {
    label: "New channel",
    description: "Open the create channel dialog",
    category: NAV,
    keys: "⇧⌘N",
    keysWindows: "Shift+Ctrl+N",
    chords: [{ key: "n", mod: true, shift: true }],
  }),
];

const BUZZ_BINDINGS: KeybindingBinding[] = [
  ...SHARED_CORE,
  binding("jump-to-conversation", {
    label: "Quick search",
    description: "Open the search dialog",
    category: NAV,
    keys: "⌘K",
    keysWindows: "Ctrl+K",
    chords: [{ key: "k", mod: true }],
  }),
  binding("browse-channels", {
    label: "Browse channels",
    description: "Open the channel browser",
    category: NAV,
    keys: "⇧⌘O",
    keysWindows: "Shift+Ctrl+O",
    chords: [{ key: "o", mod: true, shift: true }],
  }),
  binding("new-message", {
    label: "New direct message",
    description: "Open the new message composer",
    category: NAV,
    keys: "⇧⌘K",
    keysWindows: "Shift+Ctrl+K",
    chords: [{ key: "k", mod: true, shift: true }],
  }),
];

const SLACK_BINDINGS: KeybindingBinding[] = [
  ...SHARED_CORE,
  binding("jump-to-conversation", {
    label: "Jump to conversation",
    description: "Open quick search (Slack Quick Switcher)",
    category: NAV,
    keys: "⌘K",
    keysWindows: "Ctrl+K",
    chords: [{ key: "k", mod: true }],
  }),
  // Separate catalog row for ⌘T; same action as jump-to-conversation.
  binding("jump-to-conversation", {
    catalogId: "jump-to-conversation-t",
    label: "Jump to conversation",
    description: "Slack Quick Switcher alias",
    category: NAV,
    keys: "⌘T",
    keysWindows: "Ctrl+T",
    chords: [{ key: "t", mod: true }],
  }),
  binding("global-search", {
    label: "Search",
    description: "Open quick search (Slack ⌘G)",
    category: NAV,
    keys: "⌘G",
    keysWindows: "Ctrl+G",
    chords: [{ key: "g", mod: true }],
  }),
  binding("browse-channels", {
    label: "Browse channels",
    description: "Open the channel browser",
    category: NAV,
    keys: "⇧⌘L",
    keysWindows: "Shift+Ctrl+L",
    chords: [
      { key: "l", mod: true, shift: true },
      // Buzz muscle-memory alias
      { key: "o", mod: true, shift: true },
    ],
  }),
  binding("new-message", {
    label: "Compose new message",
    description: "Open the new message composer",
    category: NAV,
    keys: "⌘N",
    keysWindows: "Ctrl+N",
    chords: [
      { key: "n", mod: true },
      { key: "k", mod: true, shift: true },
    ],
  }),
  binding("toggle-members", {
    label: "Conversation details",
    description: "Show or hide the members / details sidebar",
    category: NAV,
    keys: "⇧⌘I",
    keysWindows: "Shift+Ctrl+I",
    chords: [
      { key: "i", mod: true, shift: true },
      { key: ".", mod: true },
    ],
  }),
  binding("start-or-leave-huddle", {
    label: "Start or leave huddle",
    description: "Start a huddle in the current channel, or leave if active",
    category: NAV,
    keys: "⇧⌘H",
    keysWindows: "Shift+Ctrl+H",
    chords: [{ key: "h", mod: true, shift: true }],
  }),
  binding("upload-file", {
    label: "Upload a file",
    description: "Open the file picker for the composer",
    category: NAV,
    keys: "⌘O",
    keysWindows: "Ctrl+O",
    chords: [{ key: "o", mod: true }],
  }),
  binding("prev-channel", {
    label: "Previous channel",
    description: "Jump to the previous channel in the sidebar",
    category: NAV,
    keys: "⌥↑",
    keysWindows: "Alt+↑",
    chords: [{ key: "arrowup", alt: true }],
  }),
  binding("next-channel", {
    label: "Next channel",
    description: "Jump to the next channel in the sidebar",
    category: NAV,
    keys: "⌥↓",
    keysWindows: "Alt+↓",
    chords: [{ key: "arrowdown", alt: true }],
  }),
  binding("prev-unread-channel", {
    label: "Previous unread channel",
    description: "Jump to the previous unread channel or DM",
    category: NAV,
    keys: "⌥⇧↑",
    keysWindows: "Alt+Shift+↑",
    chords: [{ key: "arrowup", alt: true, shift: true }],
  }),
  binding("next-unread-channel", {
    label: "Next unread channel",
    description: "Jump to the next unread channel or DM",
    category: NAV,
    keys: "⌥⇧↓",
    keysWindows: "Alt+Shift+↓",
    chords: [{ key: "arrowdown", alt: true, shift: true }],
  }),
  binding("format-inline-code", {
    label: "Inline code",
    description: "Toggle inline code (Slack ⇧⌘C; ⌘E also works)",
    category: FMT,
    keys: "⇧⌘C",
    keysWindows: "Shift+Ctrl+C",
    chords: [{ key: "c", mod: true, shift: true }],
  }),
  binding("format-code-block", {
    label: "Code block",
    description: "Toggle a fenced code block",
    category: FMT,
    keys: "⌥⇧⌘C",
    keysWindows: "Alt+Shift+Ctrl+C",
    chords: [{ key: "c", mod: true, shift: true, alt: true }],
  }),
  binding("format-quote", {
    label: "Quote",
    description: "Toggle blockquote formatting",
    category: FMT,
    keys: "⇧⌘9",
    keysWindows: "Shift+Ctrl+9",
    chords: [{ key: "9", mod: true, shift: true }],
  }),
  binding("format-bullet-list", {
    label: "Bulleted list",
    description: "Toggle a bulleted list",
    category: FMT,
    keys: "⇧⌘8",
    keysWindows: "Shift+Ctrl+8",
    chords: [{ key: "8", mod: true, shift: true }],
  }),
  binding("format-numbered-list", {
    label: "Numbered list",
    description: "Toggle a numbered list",
    category: FMT,
    keys: "⇧⌘7",
    keysWindows: "Shift+Ctrl+7",
    chords: [{ key: "7", mod: true, shift: true }],
  }),
];

/**
 * Built-in profiles. Add new entries here (or via {@link registerKeybindingProfile})
 * to extend the settings picker without changing listeners.
 */
export const KEYBINDING_PROFILES: Record<
  KeybindingProfileId,
  KeybindingProfile
> = {
  buzz: {
    id: "buzz",
    label: "Buzz",
    description: "Original Buzz desktop shortcuts",
    bindings: BUZZ_BINDINGS,
  },
  slack: {
    id: "slack",
    label: "Slack",
    description: "Slack-style navigation and formatting shortcuts",
    bindings: SLACK_BINDINGS,
  },
};

const EXTRA_PROFILES = new Map<KeybindingProfileId, KeybindingProfile>();

/** Register a third-party or experimental profile at runtime. */
export function registerKeybindingProfile(profile: KeybindingProfile): void {
  EXTRA_PROFILES.set(profile.id, profile);
}

export function listKeybindingProfiles(): KeybindingProfile[] {
  return [...Object.values(KEYBINDING_PROFILES), ...EXTRA_PROFILES.values()];
}

export function getKeybindingProfile(
  id: KeybindingProfileId,
): KeybindingProfile {
  return (
    KEYBINDING_PROFILES[id] ??
    EXTRA_PROFILES.get(id) ??
    KEYBINDING_PROFILES.buzz
  );
}

/** Flatten unique chords for an action in a profile (for runtime matching). */
export function chordsForAction(
  profileId: KeybindingProfileId,
  action: KeybindingActionId,
): KeybindingChord[] {
  const profile = getKeybindingProfile(profileId);
  return profile.bindings
    .filter((b) => b.action === action)
    .flatMap((b) => b.chords);
}
