import * as React from "react";

import { KEYBINDING_EVENT } from "@/shared/lib/keybindings";

/** Members / details sidebar open state + Slack ⇧⌘I / ⌘. toggle. */
export function useMembersSidebarOpen() {
  const [isMembersSidebarOpen, setIsMembersSidebarOpen] = React.useState(false);

  React.useEffect(() => {
    function onToggleMembers() {
      setIsMembersSidebarOpen((prev) => !prev);
    }
    window.addEventListener(KEYBINDING_EVENT.toggleMembers, onToggleMembers);
    return () => {
      window.removeEventListener(
        KEYBINDING_EVENT.toggleMembers,
        onToggleMembers,
      );
    };
  }, []);

  const handleToggleMembers = React.useCallback(
    () => setIsMembersSidebarOpen((prev) => !prev),
    [],
  );

  return {
    handleToggleMembers,
    isMembersSidebarOpen,
    setIsMembersSidebarOpen,
  };
}
