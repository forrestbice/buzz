/** Cross-tree shortcut actions that live outside AppShell. */
export const KEYBINDING_EVENT = {
  toggleMembers: "buzz:keybinding:toggle-members",
  uploadFile: "buzz:keybinding:upload-file",
  startOrLeaveHuddle: "buzz:keybinding:start-or-leave-huddle",
} as const;

export function dispatchKeybindingEvent(
  name: (typeof KEYBINDING_EVENT)[keyof typeof KEYBINDING_EVENT],
): void {
  window.dispatchEvent(new CustomEvent(name));
}
