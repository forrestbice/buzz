-- ── Per-community DM policy ──────────────────────────────────────────────────
-- Owner/admin-configurable via kind:9034. Used to nudge people toward channels
-- by capping group-DM size, optionally metering group-DM sends, and toggling
-- 1:1 / group DMs. Additive: previously applied files must not change checksum.
-- `communities` is an operator-global registry table (no community_id column
-- by design); these are per-row policy attributes, not tenant data in a shared
-- table.
--
-- Column contract (locked across feat/dm-enable-toggles, feat/dm-group-credits,
-- feat/dm-group-max-identities — do not rename):
--   dm_1_1_enabled            — allow 1:1 DMs (default TRUE)
--   dm_group_enabled          — allow group DMs >2 identities (default TRUE)
--   dm_group_max_identities   — max identities in a group DM; NULL = legacy 9
--   dm_group_credit_limit     — max group-DM messages sent per identity/period;
--                               NULL = unlimited
--   dm_group_credit_period    — 'day' | 'week' | 'month'; required when limit set

ALTER TABLE communities
    ADD COLUMN dm_1_1_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN dm_group_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN dm_group_max_identities INTEGER,
    ADD COLUMN dm_group_credit_limit INTEGER,
    ADD COLUMN dm_group_credit_period TEXT;

ALTER TABLE communities
    ADD CONSTRAINT chk_communities_dm_group_max_identities
        CHECK (dm_group_max_identities IS NULL OR dm_group_max_identities >= 2),
    ADD CONSTRAINT chk_communities_dm_group_credit_period
        CHECK (
            dm_group_credit_period IS NULL
            OR dm_group_credit_period IN ('day', 'week', 'month')
        ),
    ADD CONSTRAINT chk_communities_dm_group_credit_limit_period
        CHECK (
            (dm_group_credit_limit IS NULL AND dm_group_credit_period IS NULL)
            OR (dm_group_credit_limit IS NOT NULL AND dm_group_credit_period IS NOT NULL)
        ),
    ADD CONSTRAINT chk_communities_dm_group_credit_limit_positive
        CHECK (dm_group_credit_limit IS NULL OR dm_group_credit_limit >= 1);
