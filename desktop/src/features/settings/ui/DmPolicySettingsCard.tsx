import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { useCommunities } from "@/features/communities/useCommunities";
import {
  communityDmPolicyQueryKey,
  defaultCommunityDmPolicy,
  fetchCommunityDmPolicy,
  setCommunityDmPolicy,
  type CommunityDmPolicy,
} from "@/shared/api/communityDmPolicy";
import { Switch } from "@/shared/ui/switch";
import { DmMaxIdentitiesField } from "./DmMaxIdentitiesField";
import { SettingsOptionGroup, SettingsOptionRow } from "./SettingsOptionGroup";
import { SettingsSectionHeader } from "./SettingsSectionHeader";

/**
 * Communities → DM policy settings shell.
 *
 * Intern C owns enable toggles (`dm_1_1_enabled` / `dm_group_enabled`) and
 * this card. Intern A mounts {@link DmMaxIdentitiesField}. Intern B mounts
 * `DmCreditsFields` below.
 */
export function DmPolicySettingsCard() {
  const { activeCommunity } = useCommunities();
  const relayUrl = activeCommunity?.relayUrl ?? "";
  const queryClient = useQueryClient();
  const policyQuery = useQuery({
    queryKey: communityDmPolicyQueryKey(relayUrl),
    queryFn: async () => {
      if (!relayUrl) return defaultCommunityDmPolicy();
      return (
        (await fetchCommunityDmPolicy(relayUrl)) ?? defaultCommunityDmPolicy()
      );
    },
    enabled: relayUrl.length > 0,
  });
  const policy = policyQuery.data ?? defaultCommunityDmPolicy();

  const mutation = useMutation({
    mutationFn: async (
      patch: Partial<
        Pick<CommunityDmPolicy, "dm_1_1_enabled" | "dm_group_enabled">
      >,
    ) => {
      await setCommunityDmPolicy(patch);
      return patch;
    },
    onSuccess: async (patch) => {
      if (!relayUrl) return;
      queryClient.setQueryData(
        communityDmPolicyQueryKey(relayUrl),
        (current: CommunityDmPolicy | undefined) => ({
          ...(current ?? defaultCommunityDmPolicy()),
          ...patch,
        }),
      );
      await queryClient.invalidateQueries({
        queryKey: communityDmPolicyQueryKey(relayUrl),
      });
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t update DM policy.",
      );
    },
  });

  const pending = policyQuery.isPending || mutation.isPending;

  return (
    <section className="min-w-0 space-y-6" data-testid="settings-dm-policy">
      <SettingsSectionHeader
        description="Control private messages and group DMs for this community. Disabling them pushes conversation into channels."
        title="DM policy"
      />

      <SettingsOptionGroup>
        <SettingsOptionRow>
          <div className="min-w-0">
            <label
              className="text-sm font-medium"
              htmlFor="dm-1-1-enabled-switch"
            >
              Private messages
            </label>
            <p className="text-sm font-normal text-muted-foreground">
              Allow 1:1 DMs between two identities.
            </p>
          </div>
          <Switch
            checked={policy.dm_1_1_enabled}
            data-testid="dm-1-1-enabled-toggle"
            disabled={pending || !relayUrl}
            id="dm-1-1-enabled-switch"
            onCheckedChange={(checked) =>
              mutation.mutate({ dm_1_1_enabled: checked })
            }
          />
        </SettingsOptionRow>

        <SettingsOptionRow>
          <div className="min-w-0">
            <label
              className="text-sm font-medium"
              htmlFor="dm-group-enabled-switch"
            >
              Group DMs
            </label>
            <p className="text-sm font-normal text-muted-foreground">
              Allow DMs with more than two identities.
            </p>
          </div>
          <Switch
            checked={policy.dm_group_enabled}
            data-testid="dm-group-enabled-toggle"
            disabled={pending || !relayUrl}
            id="dm-group-enabled-switch"
            onCheckedChange={(checked) =>
              mutation.mutate({ dm_group_enabled: checked })
            }
          />
        </SettingsOptionRow>
      </SettingsOptionGroup>

      <DmMaxIdentitiesField />

      {/* Intern B: import and render <DmCreditsFields /> */}
    </section>
  );
}
