import assert from "node:assert/strict";
import test from "node:test";

import {
  buildDmPolicyTags,
  DEFAULT_COMMUNITY_DM_POLICY,
  KIND_SET_DM_POLICY,
  parseNip11DmPolicy,
  validateCreditDraft,
} from "./communityDmPolicy.ts";

test("KIND_SET_DM_POLICY is 9034", () => {
  assert.equal(KIND_SET_DM_POLICY, 9034);
});

test("parseNip11DmPolicy_missing_returns_defaults", () => {
  assert.deepEqual(parseNip11DmPolicy(null), DEFAULT_COMMUNITY_DM_POLICY);
  assert.deepEqual(parseNip11DmPolicy({}), DEFAULT_COMMUNITY_DM_POLICY);
  assert.deepEqual(parseNip11DmPolicy({ icon: "x" }), DEFAULT_COMMUNITY_DM_POLICY);
});

test("parseNip11DmPolicy_reads_credit_fields", () => {
  assert.deepEqual(
    parseNip11DmPolicy({
      dm_policy: {
        dm_1_1_enabled: true,
        dm_group_enabled: true,
        dm_group_credit_limit: 25,
        dm_group_credit_period: "week",
      },
    }),
    {
      dm_1_1_enabled: true,
      dm_group_enabled: true,
      dm_group_max_identities: null,
      dm_group_credit_limit: 25,
      dm_group_credit_period: "week",
    },
  );
});

test("parseNip11DmPolicy_ignores_unknown_period", () => {
  const parsed = parseNip11DmPolicy({
    dm_policy: {
      dm_group_credit_limit: 10,
      dm_group_credit_period: "year",
    },
  });
  assert.equal(parsed.dm_group_credit_period, null);
});

test("buildDmPolicyTags_partial_credits_and_clear", () => {
  assert.deepEqual(
    buildDmPolicyTags({
      dm_group_credit_limit: 25,
      dm_group_credit_period: "week",
    }),
    [
      ["dm_group_credit_limit", "25"],
      ["dm_group_credit_period", "week"],
    ],
  );
  assert.deepEqual(
    buildDmPolicyTags({
      dm_group_credit_limit: null,
      dm_group_credit_period: null,
    }),
    [
      ["dm_group_credit_limit", ""],
      ["dm_group_credit_period", ""],
    ],
  );
});

test("validateCreditDraft_unlimited_and_paired", () => {
  assert.equal(validateCreditDraft(null, null), null);
  assert.equal(validateCreditDraft(25, "week"), null);
  assert.equal(validateCreditDraft(0, "day"), "limit-not-positive");
  assert.equal(validateCreditDraft(10, null), "period-required");
  assert.equal(validateCreditDraft(null, "month"), "period-without-limit");
});
