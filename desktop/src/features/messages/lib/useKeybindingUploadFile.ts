import * as React from "react";

import { KEYBINDING_EVENT } from "@/shared/lib/keybindings";

/** Slack ⌘O — open the composer file picker. */
export function useKeybindingUploadFile(onUpload: () => unknown) {
  React.useEffect(() => {
    function onUploadFile() {
      void onUpload();
    }
    window.addEventListener(KEYBINDING_EVENT.uploadFile, onUploadFile);
    return () => {
      window.removeEventListener(KEYBINDING_EVENT.uploadFile, onUploadFile);
    };
  }, [onUpload]);
}
