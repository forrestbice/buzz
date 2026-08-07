import * as React from "react";

import { useHuddle } from "@/features/huddle/HuddleContext";
import { KEYBINDING_EVENT } from "@/shared/lib/keybindings";

/**
 * Slack ⇧⌘H — start a huddle in the active channel, or leave the current one.
 */
export function useKeybindingHuddleAction(activeChannelId: string | null) {
  const { activeEphemeralChannelId, leaveHuddle, startHuddle } = useHuddle();

  React.useEffect(() => {
    function onStartOrLeave() {
      void (async () => {
        if (activeEphemeralChannelId) {
          await leaveHuddle();
          return;
        }
        if (!activeChannelId) {
          return;
        }
        await startHuddle(activeChannelId, []);
      })();
    }
    window.addEventListener(
      KEYBINDING_EVENT.startOrLeaveHuddle,
      onStartOrLeave,
    );
    return () => {
      window.removeEventListener(
        KEYBINDING_EVENT.startOrLeaveHuddle,
        onStartOrLeave,
      );
    };
  }, [activeChannelId, activeEphemeralChannelId, leaveHuddle, startHuddle]);
}
