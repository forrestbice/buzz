/**
 * Community DM policy, Buzz extension via kind:9034 + NIP-11 `dm_policy`.
 *
 * An admin/owner publishes a kind:9034 command with one or more field tags;
 * omitted tags leave the current value unchanged. Empty string on nullable
 * fields clears them (legacy unlimited / default max of 9). Clients read the
 * effective policy from the relay's NIP-11 document.
 */

import { relayClient } from "@/shared/api/relayClient";
import { invokeTauri, signRelayEvent } from "@/shared/api/tauri";

/** Buzz: admin command to set community DM policy. */
export const KIND_SET_DM_POLICY = 9034;

/** Legacy hard cap when `dm_group_max_identities` is unset. */
export const LEGACY_DM_GROUP_MAX_IDENTITIES = 9;

export type DmCreditPeriod = "day" | "week" | "month";

export type CommunityDmPolicy = {
  dm_1_1_enabled: boolean;
  dm_group_enabled: boolean;
  dm_group_max_identities: number | null;
  dm_group_credit_limit: number | null;
  dm_group_credit_period: DmCreditPeriod | null;
};

export type CommunityDmPolicyPatch = {
  dm_1_1_enabled?: boolean;
  dm_group_enabled?: boolean;
  /** `null` clears back to the legacy cap of 9. */
  dm_group_max_identities?: number | null;
  dm_group_credit_limit?: number | null;
  dm_group_credit_period?: DmCreditPeriod | null;
};

const CREDIT_PERIODS = new Set<DmCreditPeriod>(["day", "week", "month"]);

export function defaultCommunityDmPolicy(): CommunityDmPolicy {
  return {
    dm_1_1_enabled: true,
    dm_group_enabled: true,
    dm_group_max_identities: null,
    dm_group_credit_limit: null,
    dm_group_credit_period: null,
  };
}

export function communityDmPolicyQueryKey(relayUrl: string) {
  return ["communityDmPolicy", relayUrl] as const;
}

export function effectiveDmGroupMaxIdentities(
  policy: CommunityDmPolicy | null | undefined,
): number {
  const configured = policy?.dm_group_max_identities;
  if (
    typeof configured === "number" &&
    Number.isInteger(configured) &&
    configured >= 2
  ) {
    return configured;
  }
  return LEGACY_DM_GROUP_MAX_IDENTITIES;
}

/** Other recipients (excluding the opener) allowed by this policy. */
export function maxOtherDmRecipients(
  policy: CommunityDmPolicy | null | undefined,
): number {
  return Math.max(1, effectiveDmGroupMaxIdentities(policy) - 1);
}

function asCreditPeriod(value: unknown): DmCreditPeriod | null {
  return typeof value === "string" &&
    CREDIT_PERIODS.has(value as DmCreditPeriod)
    ? (value as DmCreditPeriod)
    : null;
}

export function parseCommunityDmPolicy(raw: unknown): CommunityDmPolicy | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const max = value.dm_group_max_identities;
  const limit = value.dm_group_credit_limit;
  return {
    dm_1_1_enabled: value.dm_1_1_enabled !== false,
    dm_group_enabled: value.dm_group_enabled !== false,
    dm_group_max_identities:
      typeof max === "number" && Number.isInteger(max) ? max : null,
    dm_group_credit_limit:
      typeof limit === "number" && Number.isInteger(limit) ? limit : null,
    dm_group_credit_period: asCreditPeriod(value.dm_group_credit_period),
  };
}

/**
 * Fetch a community's DM policy from its relay's NIP-11 document (plain
 * unauthenticated HTTP via the Tauri backend). Unreachable relay → null.
 */
export async function fetchCommunityDmPolicy(
  relayUrl: string,
): Promise<CommunityDmPolicy | null> {
  const raw = await invokeTauri<unknown>("fetch_community_dm_policy", {
    relayUrl,
  });
  return parseCommunityDmPolicy(raw);
}

function tagValue(value: boolean | number | string | null): string {
  if (value === null) return "";
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

/** Kind:9034 tags for a partial update. `null` serializes as "" (clear). */
export function dmPolicyPatchTags(patch: CommunityDmPolicyPatch): string[][] {
  const tags: string[][] = [];
  if (patch.dm_1_1_enabled !== undefined) {
    tags.push(["dm_1_1_enabled", tagValue(patch.dm_1_1_enabled)]);
  }
  if (patch.dm_group_enabled !== undefined) {
    tags.push(["dm_group_enabled", tagValue(patch.dm_group_enabled)]);
  }
  if (patch.dm_group_max_identities !== undefined) {
    tags.push([
      "dm_group_max_identities",
      tagValue(patch.dm_group_max_identities),
    ]);
  }
  if (patch.dm_group_credit_limit !== undefined) {
    tags.push(["dm_group_credit_limit", tagValue(patch.dm_group_credit_limit)]);
  }
  if (patch.dm_group_credit_period !== undefined) {
    tags.push([
      "dm_group_credit_period",
      tagValue(patch.dm_group_credit_period),
    ]);
  }
  return tags;
}

/**
 * Publish a kind:9034 partial update. Requires relay admin/owner role.
 */
export async function setCommunityDmPolicy(
  patch: CommunityDmPolicyPatch,
): Promise<void> {
  const tags = dmPolicyPatchTags(patch);
  if (tags.length === 0) return;
  const event = await signRelayEvent({
    kind: KIND_SET_DM_POLICY,
    content: "",
    tags,
  });
  await relayClient.publishEvent(
    event,
    "Timed out while updating DM policy.",
    "Failed to update DM policy.",
  );
}
