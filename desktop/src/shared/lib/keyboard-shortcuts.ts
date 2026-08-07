import {
  getKeybindingProfile,
  getKeybindingProfileId,
  type KeybindingProfileId,
} from "@/shared/lib/keybindings";
import { isMacPlatform } from "@/shared/lib/platform";

export type ShortcutCategory =
  | "Navigation"
  | "Messages"
  | "Formatting"
  | "Zoom";

export type KeyboardShortcut = {
  id: string;
  label: string;
  description: string;
  keys: string;
  keysWindows: string;
  category: ShortcutCategory;
};

/**
 * Shortcuts that are not profile-owned (OS chrome, zoom, composer basics).
 * Profile-specific navigation/formatting come from the active keybinding profile.
 */
export const UNIVERSAL_KEYBOARD_SHORTCUTS: KeyboardShortcut[] = [
  {
    id: "open-settings",
    label: "Settings",
    description: "Open or close settings",
    keys: "⌘,",
    keysWindows: "Ctrl+,",
    category: "Navigation",
  },
  {
    id: "go-back",
    label: "Go back",
    description: "Navigate to the previous page",
    keys: "⌘[",
    keysWindows: "Alt+←",
    category: "Navigation",
  },
  {
    id: "go-forward",
    label: "Go forward",
    description: "Navigate to the next page",
    keys: "⌘]",
    keysWindows: "Alt+→",
    category: "Navigation",
  },
  {
    id: "find-in-channel",
    label: "Find in channel",
    description: "Search messages in current channel",
    keys: "⌘F",
    keysWindows: "Ctrl+F",
    category: "Navigation",
  },
  {
    id: "toggle-sidebar",
    label: "Toggle sidebar",
    description: "Show or hide the sidebar",
    keys: "⌘S",
    keysWindows: "Ctrl+S",
    category: "Navigation",
  },
  {
    id: "mark-current-read",
    label: "Mark as read",
    description: "Mark the current conversation as read",
    keys: "Escape",
    keysWindows: "Escape",
    category: "Navigation",
  },
  {
    id: "mark-all-read",
    label: "Mark all as read",
    description: "Mark all conversations as read",
    keys: "⇧Escape",
    keysWindows: "Shift+Escape",
    category: "Navigation",
  },
  {
    id: "zoom-in",
    label: "Zoom in",
    description: "Increase the zoom level",
    keys: "⌘+",
    keysWindows: "Ctrl+=",
    category: "Zoom",
  },
  {
    id: "zoom-out",
    label: "Zoom out",
    description: "Decrease the zoom level",
    keys: "⌘-",
    keysWindows: "Ctrl+-",
    category: "Zoom",
  },
  {
    id: "zoom-reset",
    label: "Reset zoom",
    description: "Reset zoom to default level",
    keys: "⌘0",
    keysWindows: "Ctrl+0",
    category: "Zoom",
  },
  {
    id: "send-message",
    label: "Send message",
    description: "Send the current message",
    keys: "Enter",
    keysWindows: "Enter",
    category: "Messages",
  },
  {
    id: "new-line",
    label: "New line",
    description: "Insert a line break in the composer",
    keys: "Shift+Enter",
    keysWindows: "Shift+Enter",
    category: "Messages",
  },
  {
    id: "publish-note",
    label: "Publish note",
    description: "Publish a Pulse note",
    keys: "⌘Enter",
    keysWindows: "Ctrl+Enter",
    category: "Messages",
  },
  {
    id: "close-dialog",
    label: "Close dialog",
    description: "Close the current dialog or settings",
    keys: "Escape",
    keysWindows: "Escape",
    category: "Messages",
  },
  {
    id: "push-to-talk",
    label: "Push to talk",
    description: "Hold to unmute in a huddle",
    keys: "Ctrl+Space",
    keysWindows: "Ctrl+Space",
    category: "Messages",
  },
  {
    id: "format-bold",
    label: "Bold",
    description: "Toggle bold formatting",
    keys: "⌘B",
    keysWindows: "Ctrl+B",
    category: "Formatting",
  },
  {
    id: "format-italic",
    label: "Italic",
    description: "Toggle italic formatting",
    keys: "⌘I",
    keysWindows: "Ctrl+I",
    category: "Formatting",
  },
  {
    id: "format-strikethrough",
    label: "Strikethrough",
    description: "Toggle strikethrough formatting",
    keys: "⌘⇧X",
    keysWindows: "Ctrl+Shift+X",
    category: "Formatting",
  },
  {
    id: "format-code",
    label: "Inline code",
    description: "Toggle inline code formatting",
    keys: "⌘E",
    keysWindows: "Ctrl+E",
    category: "Formatting",
  },
  {
    id: "format-link",
    label: "Insert link",
    description:
      "Link the selected composer text, or edit the link under the caret",
    keys: "⌘K",
    keysWindows: "Ctrl+K",
    category: "Formatting",
  },
];

/** @deprecated Prefer {@link UNIVERSAL_KEYBOARD_SHORTCUTS} + profile bindings. */
export const KEYBOARD_SHORTCUTS = UNIVERSAL_KEYBOARD_SHORTCUTS;

const CATEGORY_ORDER: ShortcutCategory[] = [
  "Navigation",
  "Messages",
  "Formatting",
  "Zoom",
];

function profileBindingsAsShortcuts(
  profileId: KeybindingProfileId,
): KeyboardShortcut[] {
  return getKeybindingProfile(profileId).bindings.map((binding) => ({
    id: binding.catalogId ?? binding.action,
    label: binding.label,
    description: binding.description,
    keys: binding.keys,
    keysWindows: binding.keysWindows,
    category: binding.category,
  }));
}

/**
 * Merged catalog for Settings: active profile bindings, then universal chords.
 * Profile rows win when ids collide (e.g. profile-owned browse-channels).
 */
export function getShortcutsByCategory(
  profileId: KeybindingProfileId = getKeybindingProfileId(),
): Map<ShortcutCategory, KeyboardShortcut[]> {
  const byId = new Map<string, KeyboardShortcut>();
  for (const shortcut of profileBindingsAsShortcuts(profileId)) {
    byId.set(shortcut.id, shortcut);
  }
  for (const shortcut of UNIVERSAL_KEYBOARD_SHORTCUTS) {
    if (!byId.has(shortcut.id)) {
      byId.set(shortcut.id, shortcut);
    }
  }

  const all = [...byId.values()];
  const map = new Map<ShortcutCategory, KeyboardShortcut[]>();
  for (const cat of CATEGORY_ORDER) {
    map.set(
      cat,
      all.filter((s) => s.category === cat),
    );
  }
  return map;
}

export function getPlatformKeys(shortcut: KeyboardShortcut): string {
  return isMacPlatform() ? shortcut.keys : shortcut.keysWindows;
}

/**
 * Platform-appropriate key hint for a shortcut id — prefers the active
 * keybinding profile, then the universal registry.
 */
export function getPlatformKeysById(id: string): string | null {
  const profileId = getKeybindingProfileId();
  const profileBinding = getKeybindingProfile(profileId).bindings.find(
    (b) => (b.catalogId ?? b.action) === id || b.action === id,
  );
  if (profileBinding) {
    return getPlatformKeys({
      id: profileBinding.catalogId ?? profileBinding.action,
      label: profileBinding.label,
      description: profileBinding.description,
      keys: profileBinding.keys,
      keysWindows: profileBinding.keysWindows,
      category: profileBinding.category,
    });
  }
  const shortcut = UNIVERSAL_KEYBOARD_SHORTCUTS.find((s) => s.id === id);
  return shortcut ? getPlatformKeys(shortcut) : null;
}
