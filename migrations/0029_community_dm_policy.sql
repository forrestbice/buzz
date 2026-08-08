-- ── Per-community DM policy (enable toggles, group size, credits) ────────────
-- Set by relay admins/owners via the kind:9034 command. Served to clients in
-- the NIP-11 `dm_policy` object, bound to the community resolved from the
-- request Host (same row-zero seam as WS/NIP-05 / workspace icon).
--
-- Additive migration: previously applied files must not change checksum.
-- `communities` is an operator-global registry table (no community_id column
-- by design); these are per-row policy attributes, not tenant data in a
-- shared table.
--
-- Column names are a shared contract across feat/dm-enable-toggles,
-- feat/dm-group-max-identities, and feat/dm-group-credits — do not rename.
--
-- Semantics:
--   dm_1_1_enabled            — allow 1:1 DMs (default TRUE)
--   dm_group_enabled          — allow group DMs, >2 identities (default TRUE)
--   dm_group_max_identities   — max identities in a group DM; NULL = legacy cap 9
--   dm_group_credit_limit     — max group-DM messages sent per identity per period;
--                               NULL = unlimited
--   dm_group_credit_period    — 'day' | 'week' | 'month'; required when limit is set

ALTER TABLE communities
    ADD COLUMN dm_1_1_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN dm_group_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN dm_group_max_identities INTEGER,
    ADD COLUMN dm_group_credit_limit INTEGER,
    ADD COLUMN dm_group_credit_period TEXT;

ALTER TABLE communities
    ADD CONSTRAINT chk_communities_dm_group_max_identities
        CHECK (dm_group_max_identities IS NULL OR dm_group_max_identities >= 2),
    ADD CONSTRAINT chk_communities_dm_group_credit_limit
        CHECK (dm_group_credit_limit IS NULL OR dm_group_credit_limit >= 1),
    ADD CONSTRAINT chk_communities_dm_group_credit_period
        CHECK (
            dm_group_credit_period IS NULL
            OR dm_group_credit_period IN ('day', 'week', 'month')
        ),
    ADD CONSTRAINT chk_communities_dm_group_credit_pair
        CHECK (
            (dm_group_credit_limit IS NULL AND dm_group_credit_period IS NULL)
            OR (dm_group_credit_limit IS NOT NULL AND dm_group_credit_period IS NOT NULL)
        );
