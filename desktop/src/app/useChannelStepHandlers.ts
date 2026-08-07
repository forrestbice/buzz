import * as React from "react";

import type { Channel } from "@/shared/api/types";

/**
 * Step through sidebar channels (optionally unread-only), wrapping at ends.
 * Returns null when there is nowhere to go.
 */
export function stepChannelId(
  channels: readonly Channel[],
  activeId: string | null,
  direction: -1 | 1,
  unreadIds?: ReadonlySet<string>,
): string | null {
  const pool =
    unreadIds && unreadIds.size > 0
      ? channels.filter((channel) => unreadIds.has(channel.id))
      : [...channels];
  if (pool.length === 0) {
    return null;
  }

  const currentIndex = activeId
    ? pool.findIndex((channel) => channel.id === activeId)
    : -1;
  const start = currentIndex >= 0 ? currentIndex : direction > 0 ? -1 : 0;
  const nextIndex =
    (((start + direction) % pool.length) + pool.length) % pool.length;
  const next = pool[nextIndex];
  if (!next || next.id === activeId) {
    return pool.length > 1
      ? (pool[(nextIndex + direction + pool.length) % pool.length]?.id ?? null)
      : null;
  }
  return next.id;
}

export function useChannelStepHandlers({
  channels,
  activeChannelId,
  unreadChannelIds,
  goChannel,
}: {
  channels: Channel[];
  activeChannelId: string | null;
  unreadChannelIds: ReadonlySet<string> | string[];
  goChannel: (channelId: string) => void | Promise<void> | Promise<boolean>;
}) {
  const unreadSet = React.useMemo(() => {
    if (unreadChannelIds instanceof Set) {
      return unreadChannelIds;
    }
    return new Set(unreadChannelIds);
  }, [unreadChannelIds]);

  const onPrevChannel = React.useCallback(() => {
    const id = stepChannelId(channels, activeChannelId, -1);
    if (id) void goChannel(id);
  }, [activeChannelId, channels, goChannel]);

  const onNextChannel = React.useCallback(() => {
    const id = stepChannelId(channels, activeChannelId, 1);
    if (id) void goChannel(id);
  }, [activeChannelId, channels, goChannel]);

  const onPrevUnreadChannel = React.useCallback(() => {
    const id = stepChannelId(channels, activeChannelId, -1, unreadSet);
    if (id) void goChannel(id);
  }, [activeChannelId, channels, goChannel, unreadSet]);

  const onNextUnreadChannel = React.useCallback(() => {
    const id = stepChannelId(channels, activeChannelId, 1, unreadSet);
    if (id) void goChannel(id);
  }, [activeChannelId, channels, goChannel, unreadSet]);

  return {
    onPrevChannel,
    onNextChannel,
    onPrevUnreadChannel,
    onNextUnreadChannel,
  };
}
