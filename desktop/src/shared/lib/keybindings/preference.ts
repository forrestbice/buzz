import * as React from "react";

import { getKeybindingProfile, listKeybindingProfiles } from "./profiles";
import type { KeybindingProfileId } from "./types";

const STORAGE_KEY = "buzz.keybindings.profile";

/** Default for this Slack-keybindings work: Slack chords out of the box. */
export const DEFAULT_KEYBINDING_PROFILE: KeybindingProfileId = "slack";

const listeners = new Set<() => void>();

let activeProfileId = readStoredProfileId();

function isKnownProfileId(value: string): boolean {
  return listKeybindingProfiles().some((profile) => profile.id === value);
}

function parseProfileId(value: string | null | undefined): KeybindingProfileId {
  if (typeof value === "string" && isKnownProfileId(value)) {
    return value;
  }
  return DEFAULT_KEYBINDING_PROFILE;
}

function readStoredProfileId(): KeybindingProfileId {
  try {
    return parseProfileId(globalThis.localStorage?.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_KEYBINDING_PROFILE;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): KeybindingProfileId {
  return activeProfileId;
}

function getServerSnapshot(): KeybindingProfileId {
  return DEFAULT_KEYBINDING_PROFILE;
}

export function getKeybindingProfileId(): KeybindingProfileId {
  return activeProfileId;
}

export function setKeybindingProfileId(id: KeybindingProfileId): void {
  if (!isKnownProfileId(id)) {
    return;
  }
  activeProfileId = id;
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, id);
  } catch {
    // best-effort
  }
  for (const listener of listeners) {
    listener();
  }
}

export function useKeybindingProfileId(): KeybindingProfileId {
  return React.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function useKeybindingProfile() {
  const id = useKeybindingProfileId();
  return getKeybindingProfile(id);
}
