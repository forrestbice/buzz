import * as React from "react";

import {
  dispatchKeybindingEvent,
  getKeybindingProfile,
  KEYBINDING_EVENT,
  matchesChord,
  useKeybindingProfileId,
  type KeybindingActionId,
} from "@/shared/lib/keybindings";

type UseNavigationShortcutsOptions = {
  disabled?: boolean;
  onBrowseChannels: () => void;
  onCreateChannel: () => void;
  onGoHome: () => void;
  onNewMessage: () => void;
  onOpenSearch: () => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onPrevUnreadChannel: () => void;
  onNextUnreadChannel: () => void;
};

type HandlerName = keyof Omit<UseNavigationShortcutsOptions, "disabled">;

const ACTION_HANDLER_KEY: Record<
  KeybindingActionId,
  HandlerName | "event:members" | "event:upload" | "event:huddle" | null
> = {
  "jump-to-conversation": "onOpenSearch",
  "global-search": "onOpenSearch",
  "browse-channels": "onBrowseChannels",
  "new-message": "onNewMessage",
  "new-channel": "onCreateChannel",
  "go-home": "onGoHome",
  "prev-channel": "onPrevChannel",
  "next-channel": "onNextChannel",
  "prev-unread-channel": "onPrevUnreadChannel",
  "next-unread-channel": "onNextUnreadChannel",
  "toggle-members": "event:members",
  "upload-file": "event:upload",
  "start-or-leave-huddle": "event:huddle",
  "format-inline-code": null,
  "format-code-block": null,
  "format-quote": null,
  "format-bullet-list": null,
  "format-numbered-list": null,
};

/**
 * App-wide navigation chords driven by the active keybinding profile.
 * Yields when a focused surface already called `preventDefault()`.
 * Formatting chords are handled in the composer editor keymap.
 */
export function useNavigationShortcuts({
  disabled = false,
  onBrowseChannels,
  onCreateChannel,
  onGoHome,
  onNewMessage,
  onOpenSearch,
  onPrevChannel,
  onNextChannel,
  onPrevUnreadChannel,
  onNextUnreadChannel,
}: UseNavigationShortcutsOptions) {
  const profileId = useKeybindingProfileId();

  React.useLayoutEffect(() => {
    if (disabled) {
      return;
    }

    const profile = getKeybindingProfile(profileId);
    const handlers: Record<HandlerName, () => void> = {
      onBrowseChannels,
      onCreateChannel,
      onGoHome,
      onNewMessage,
      onOpenSearch,
      onPrevChannel,
      onNextChannel,
      onPrevUnreadChannel,
      onNextUnreadChannel,
    };

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.repeat) {
        return;
      }

      for (const binding of profile.bindings) {
        const target = ACTION_HANDLER_KEY[binding.action];
        if (target === null) {
          continue;
        }
        for (const chord of binding.chords) {
          if (!matchesChord(event, chord)) {
            continue;
          }
          event.preventDefault();
          if (target === "event:members") {
            dispatchKeybindingEvent(KEYBINDING_EVENT.toggleMembers);
          } else if (target === "event:upload") {
            dispatchKeybindingEvent(KEYBINDING_EVENT.uploadFile);
          } else if (target === "event:huddle") {
            dispatchKeybindingEvent(KEYBINDING_EVENT.startOrLeaveHuddle);
          } else {
            handlers[target]();
          }
          return;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    disabled,
    onBrowseChannels,
    onCreateChannel,
    onGoHome,
    onNewMessage,
    onOpenSearch,
    onPrevChannel,
    onNextChannel,
    onPrevUnreadChannel,
    onNextUnreadChannel,
    profileId,
  ]);
}
