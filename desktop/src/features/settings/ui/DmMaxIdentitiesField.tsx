import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { toast } from "sonner";

import { useCommunities } from "@/features/communities/useCommunities";
import {
  defaultCommunityDmPolicy,
  effectiveDmGroupMaxIdentities,
  fetchCommunityDmPolicy,
  LEGACY_DM_GROUP_MAX_IDENTITIES,
  setCommunityDmPolicy,
  type CommunityDmPolicy,
} from "@/shared/api/communityDmPolicy";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { SettingsOptionGroup, SettingsOptionRow } from "./SettingsOptionGroup";

export const communityDmPolicyQueryKey = (relayUrl: string) =>
  ["communityDmPolicy", relayUrl] as const;

function parseMaxInput(raw: string): number | null | "invalid" {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isInteger(parsed) || String(parsed) !== trimmed) return "invalid";
  if (parsed < 2 || parsed > 256) return "invalid";
  return parsed;
}

/**
 * Settings control for `dm_group_max_identities`. Intern C's DM policy card
 * should import this; Intern B's credits fields mount alongside it.
 */
export function DmMaxIdentitiesField() {
  const { activeCommunity } = useCommunities();
  const relayUrl = activeCommunity?.relayUrl;
  const queryClient = useQueryClient();
  const policyQuery = useQuery({
    queryKey: communityDmPolicyQueryKey(relayUrl ?? ""),
    queryFn: async () => {
      if (!relayUrl) return defaultCommunityDmPolicy();
      return (
        (await fetchCommunityDmPolicy(relayUrl)) ?? defaultCommunityDmPolicy()
      );
    },
    enabled: Boolean(relayUrl),
  });
  const policy: CommunityDmPolicy =
    policyQuery.data ?? defaultCommunityDmPolicy();
  const persistedMax = policy.dm_group_max_identities;
  const [draft, setDraft] = React.useState(
    persistedMax == null ? "" : String(persistedMax),
  );

  React.useEffect(() => {
    setDraft(persistedMax == null ? "" : String(persistedMax));
  }, [persistedMax]);

  const mutation = useMutation({
    mutationFn: (next: number | null) =>
      setCommunityDmPolicy({ dm_group_max_identities: next }),
    onSuccess: async (_data, next) => {
      if (!relayUrl) return;
      queryClient.setQueryData<CommunityDmPolicy>(
        communityDmPolicyQueryKey(relayUrl),
        {
          ...policy,
          dm_group_max_identities: next,
        },
      );
      await queryClient.invalidateQueries({
        queryKey: communityDmPolicyQueryKey(relayUrl),
      });
    },
  });

  const parsed = parseMaxInput(draft);
  const dirty =
    parsed !== "invalid" &&
    parsed !== persistedMax &&
    !(parsed === null && persistedMax == null);
  const invalid = parsed === "invalid";

  async function save() {
    if (parsed === "invalid") {
      toast.error(
        "Max identities must be an integer from 2 to 256, or blank for the default of 9.",
      );
      return;
    }
    try {
      await mutation.mutateAsync(parsed);
      toast.success(
        parsed == null
          ? `Group DMs use the default cap of ${LEGACY_DM_GROUP_MAX_IDENTITIES}.`
          : `Group DMs are limited to ${parsed} identities.`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Couldn’t update the group DM identity cap.",
      );
    }
  }

  return (
    <SettingsOptionGroup>
      <SettingsOptionRow className="items-start py-4">
        <div className="min-w-0">
          <p className="text-sm font-medium">Max identities in a group DM</p>
          <p className="text-sm font-normal text-muted-foreground">
            Caps how many people or agents can share a DM. Leave blank for the
            default of {LEGACY_DM_GROUP_MAX_IDENTITIES}. Currently effective:{" "}
            {effectiveDmGroupMaxIdentities(policy)}.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Input
            aria-label="Max identities in a group DM"
            className="h-8 w-20 text-right"
            data-testid="dm-max-identities-input"
            disabled={!relayUrl || mutation.isPending || policyQuery.isLoading}
            inputMode="numeric"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void save();
              }
            }}
            placeholder={String(LEGACY_DM_GROUP_MAX_IDENTITIES)}
            value={draft}
          />
          <Button
            data-testid="dm-max-identities-save"
            disabled={!dirty || invalid || mutation.isPending || !relayUrl}
            onClick={() => void save()}
            size="sm"
            type="button"
          >
            Save
          </Button>
        </div>
      </SettingsOptionRow>
    </SettingsOptionGroup>
  );
}
