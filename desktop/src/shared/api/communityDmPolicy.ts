/**
 * Community DM policy, set via kind:9034 and advertised on NIP-11 as `dm_policy`.
 *
 * Shared contract across Intern A (max identities), Intern B (credits), and
 * Intern C (enable toggles). Column / tag names are locked — do not rename.
 */

import { relayClient } from "@/shared/api/relayClient";
import { invokeTauri, signRelayEvent } from "@/shared/api/tauri";

/** Buzz: admin command to set community DM policy. */
export const KIND_SET_DM_POLICY = 9034;

export type DmCreditPeriod = "day" | "week" | "month";

export type CommunityDmPolicy = {
  dm_1_1_enabled: boolean;
  dm_group_enabled: boolean;
  dm_group_max_identities: number | null;
  dm_group_credit_limit: number | null;
  dm_group_credit_period: DmCreditPeriod | null;
};

export type CommunityDmPolicyPatch = Partial<CommunityDmPolicy>;

export const DEFAULT_COMMUNITY_DM_POLICY: CommunityDmPolicy = {
  dm_1_1_enabled: true,
  dm_group_enabled: true,
  dm_group_max_identities: null,
  dm_group_credit_limit: null,
  dm_group_credit_period: null,
};

const CREDIT_PERIODS = new Set<DmCreditPeriod>(["day", "week", "month"]);

export function isDmCreditPeriod(value: unknown): value is DmCreditPeriod {
  return typeof value === "string" && CREDIT_PERIODS.has(value as DmCreditPeriod);
}

function optionalNumber(value: unknown): number | null {
  if (value == null || value === "") return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/** Parse a NIP-11 document's `dm_policy` object. Missing/malformed → defaults. */
export function parseNip11DmPolicy(doc: unknown): CommunityDmPolicy {
  if (!doc || typeof doc !== "object") return { ...DEFAULT_COMMUNITY_DM_POLICY };
  const raw = (doc as { dm_policy?: unknown }).dm_policy;
  if (!raw || typeof raw !== "object") return { ...DEFAULT_COMMUNITY_DM_POLICY };
  const policy = raw as Record<string, unknown>;
  const period = policy.dm_group_credit_period;
  return {
    dm_1_1_enabled: policy.dm_1_1_enabled !== false,
    dm_group_enabled: policy.dm_group_enabled !== false,
    dm_group_max_identities: optionalNumber(policy.dm_group_max_identities),
    dm_group_credit_limit: optionalNumber(policy.dm_group_credit_limit),
    dm_group_credit_period: isDmCreditPeriod(period) ? period : null,
  };
}

/** Kind:9034 tags for a partial update. `null` serializes as "" (clear). */
export function buildDmPolicyTags(patch: CommunityDmPolicyPatch): string[][] {
  const tags: string[][] = [];
  if (patch.dm_1_1_enabled !== undefined) {
    tags.push(["dm_1_1_enabled", patch.dm_1_1_enabled ? "true" : "false"]);
  }
  if (patch.dm_group_enabled !== undefined) {
    tags.push(["dm_group_enabled", patch.dm_group_enabled ? "true" : "false"]);
  }
  if (patch.dm_group_max_identities !== undefined) {
    tags.push([
      "dm_group_max_identities",
      patch.dm_group_max_identities == null
        ? ""
        : String(patch.dm_group_max_identities),
    ]);
  }
  if (patch.dm_group_credit_limit !== undefined) {
    tags.push([
      "dm_group_credit_limit",
      patch.dm_group_credit_limit == null
        ? ""
        : String(patch.dm_group_credit_limit),
    ]);
  }
  if (patch.dm_group_credit_period !== undefined) {
    tags.push(["dm_group_credit_period", patch.dm_group_credit_period ?? ""]);
  }
  return tags;
}

export type CreditDraftError =
  | "limit-not-positive"
  | "period-required"
  | "period-without-limit";

/** Validate a credits draft before publishing kind:9034. */
export function validateCreditDraft(
  limit: number | null,
  period: DmCreditPeriod | null,
): CreditDraftError | null {
  if (limit == null && period == null) return null;
  if (limit == null && period != null) return "period-without-limit";
  if (limit != null && limit < 1) return "limit-not-positive";
  if (limit != null && period == null) return "period-required";
  return null;
}

/**
 * Fetch DM policy from the relay's NIP-11 document. Unreachable / old relay
 * without `dm_policy` → defaults (DMs on, unlimited credits).
 */
export async function fetchCommunityDmPolicy(
  relayUrl: string,
): Promise<CommunityDmPolicy> {
  const doc = await invokeTauri<unknown>("fetch_community_dm_policy", {
    relayUrl,
  });
  return parseNip11DmPolicy({ dm_policy: doc });
}

/**
 * Publish a kind:9034 partial update. Requires relay admin/owner — the relay
 * rejects the command otherwise.
 */
export async function setCommunityDmPolicy(
  patch: CommunityDmPolicyPatch,
): Promise<void> {
  const tags = buildDmPolicyTags(patch);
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
