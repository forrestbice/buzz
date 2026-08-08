import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";
import { toast } from "sonner";

import { useCommunities } from "@/features/communities/useCommunities";
import {
  DEFAULT_COMMUNITY_DM_POLICY,
  fetchCommunityDmPolicy,
  setCommunityDmPolicy,
  type CommunityDmPolicy,
} from "@/shared/api/communityDmPolicy";
import { SettingsSectionHeader } from "./SettingsSectionHeader";
import { DmCreditsFields, type DmCreditsValue } from "./DmCreditsFields";

export const communityDmPolicyQueryKey = (relayUrl: string) =>
  ["communityDmPolicy", relayUrl] as const;

/**
 * Settings → DM policy.
 *
 * Intern C owns this shell + enable toggles. Intern A mounts max-identities.
 * Intern B owns {@link DmCreditsFields} (group DM credits).
 */
export function DmPolicySettingsCard() {
  const { activeCommunity } = useCommunities();
  const relayUrl = activeCommunity?.relayUrl;
  const queryClient = useQueryClient();
  const policyQuery = useQuery({
    enabled: Boolean(relayUrl),
    queryFn: () => fetchCommunityDmPolicy(relayUrl ?? ""),
    queryKey: communityDmPolicyQueryKey(relayUrl ?? ""),
  });
  const persisted = policyQuery.data ?? DEFAULT_COMMUNITY_DM_POLICY;
  const [credits, setCredits] = React.useState<DmCreditsValue>({
    limit: persisted.dm_group_credit_limit,
    period: persisted.dm_group_credit_period,
  });

  React.useEffect(() => {
    setCredits({
      limit: persisted.dm_group_credit_limit,
      period: persisted.dm_group_credit_period,
    });
  }, [persisted.dm_group_credit_limit, persisted.dm_group_credit_period]);

  const saveCredits = useMutation({
    mutationFn: async (next: DmCreditsValue) => {
      await setCommunityDmPolicy({
        dm_group_credit_limit: next.limit,
        dm_group_credit_period: next.period,
      });
      return next;
    },
    onError: (error) => {
      toast.error(
        error instanceof Error ? error.message : "Couldn’t update DM credits.",
      );
    },
    onSuccess: async (next) => {
      if (!relayUrl) return;
      queryClient.setQueryData<CommunityDmPolicy>(
        communityDmPolicyQueryKey(relayUrl),
        (current) => ({
          ...(current ?? DEFAULT_COMMUNITY_DM_POLICY),
          dm_group_credit_limit: next.limit,
          dm_group_credit_period: next.period,
        }),
      );
      await queryClient.invalidateQueries({
        queryKey: communityDmPolicyQueryKey(relayUrl),
      });
      toast.success("Group DM credits updated.");
    },
  });

  return (
    <section className="min-w-0 space-y-8" data-testid="settings-dm-policy">
      <SettingsSectionHeader
        description="Limit private and group DMs so conversation stays in channels. These settings apply to this community."
        title="DM policy"
      />

      {/* Intern C: mount 1:1 / group DM enable toggles here. */}

      {/* Intern A: mount <DmMaxIdentitiesField /> here. */}

      <DmCreditsFields
        disabled={!relayUrl || policyQuery.isPending}
        onChange={setCredits}
        onSave={() => saveCredits.mutate(credits)}
        saving={saveCredits.isPending}
        value={credits}
      />
    </section>
  );
}
