import assert from "node:assert/strict";
import test from "node:test";

import {
  defaultCommunityDmPolicy,
  dmPolicyPatchTags,
  effectiveDmGroupMaxIdentities,
  LEGACY_DM_GROUP_MAX_IDENTITIES,
  maxOtherDmRecipients,
  parseCommunityDmPolicy,
} from "./communityDmPolicy.ts";

test("effectiveDmGroupMaxIdentities uses legacy 9 when unset", () => {
  assert.equal(
    effectiveDmGroupMaxIdentities(null),
    LEGACY_DM_GROUP_MAX_IDENTITIES,
  );
  assert.equal(
    effectiveDmGroupMaxIdentities(defaultCommunityDmPolicy()),
    LEGACY_DM_GROUP_MAX_IDENTITIES,
  );
  assert.equal(maxOtherDmRecipients(null), 8);
});

test("effectiveDmGroupMaxIdentities honors a configured cap", () => {
  const policy = {
    ...defaultCommunityDmPolicy(),
    dm_group_max_identities: 3,
  };
  assert.equal(effectiveDmGroupMaxIdentities(policy), 3);
  assert.equal(maxOtherDmRecipients(policy), 2);
});

test("parseCommunityDmPolicy accepts NIP-11 payloads and ignores junk", () => {
  assert.equal(parseCommunityDmPolicy(null), null);
  const parsed = parseCommunityDmPolicy({
    dm_1_1_enabled: true,
    dm_group_enabled: false,
    dm_group_max_identities: 4,
    dm_group_credit_limit: 25,
    dm_group_credit_period: "week",
  });
  assert.deepEqual(parsed, {
    dm_1_1_enabled: true,
    dm_group_enabled: false,
    dm_group_max_identities: 4,
    dm_group_credit_limit: 25,
    dm_group_credit_period: "week",
  });
  assert.equal(
    parseCommunityDmPolicy({ dm_group_credit_period: "yearly" })
      ?.dm_group_credit_period,
    null,
  );
});

test("dmPolicyPatchTags encodes enable toggles and omits unspecified fields", () => {
  assert.deepEqual(
    dmPolicyPatchTags({
      dm_1_1_enabled: false,
      dm_group_enabled: true,
    }),
    [
      ["dm_1_1_enabled", "false"],
      ["dm_group_enabled", "true"],
    ],
  );
  assert.deepEqual(dmPolicyPatchTags({ dm_group_enabled: false }), [
    ["dm_group_enabled", "false"],
  ]);
});
