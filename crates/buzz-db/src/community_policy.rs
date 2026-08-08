//! Per-community DM policy (kind:9034 / migration 0029).

use serde::{Deserialize, Serialize};
use sqlx::{PgPool, Row};

use crate::error::Result;
use buzz_core::CommunityId;

/// Legacy hard cap when `dm_group_max_identities` is unset.
pub const LEGACY_DM_MAX_IDENTITIES: usize = 9;

/// Effective community DM policy row.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct CommunityDmPolicy {
    /// Allow 1:1 DMs.
    pub dm_1_1_enabled: bool,
    /// Allow group DMs (more than 2 identities).
    pub dm_group_enabled: bool,
    /// Max identities in a group DM; `None` means the legacy cap of 9.
    pub dm_group_max_identities: Option<i32>,
    /// Max group-DM messages a sender may send per period; `None` = unlimited.
    pub dm_group_credit_limit: Option<i32>,
    /// Credit window: `day`, `week`, or `month`. Required when a limit is set.
    pub dm_group_credit_period: Option<String>,
}

impl Default for CommunityDmPolicy {
    fn default() -> Self {
        Self {
            dm_1_1_enabled: true,
            dm_group_enabled: true,
            dm_group_max_identities: None,
            dm_group_credit_limit: None,
            dm_group_credit_period: None,
        }
    }
}

impl CommunityDmPolicy {
    /// Max identities allowed in a DM, applying the legacy cap of 9 when unset.
    pub fn effective_max_identities(&self) -> usize {
        effective_dm_max_identities(self.dm_group_max_identities)
    }

    /// Whether opening a DM with `identity_count` participants is allowed.
    ///
    /// `identity_count` is the full set (caller + others). 2 = 1:1; >2 = group.
    pub fn allows_open(&self, identity_count: usize) -> std::result::Result<(), String> {
        if identity_count < 2 {
            return Err("DM requires at least 2 identities".to_string());
        }
        if identity_count == 2 {
            if !self.dm_1_1_enabled {
                return Err("private messages are disabled in this community".to_string());
            }
            return Ok(());
        }
        if !self.dm_group_enabled {
            return Err("group DMs are disabled in this community".to_string());
        }
        Ok(())
    }

    /// Whether sending a message in a DM with `member_count` active members is
    /// allowed. Same 1:1 vs group split as [`Self::allows_open`].
    pub fn allows_message(&self, member_count: i64) -> std::result::Result<(), String> {
        if member_count <= 2 {
            if !self.dm_1_1_enabled {
                return Err("private messages are disabled in this community".to_string());
            }
            return Ok(());
        }
        if !self.dm_group_enabled {
            return Err("group DMs are disabled in this community".to_string());
        }
        Ok(())
    }
}

/// Partial update for kind:9034. `None` on a field means leave unchanged;
/// `Some(None)` on nullable fields clears them back to NULL.
#[derive(Debug, Clone, Default)]
pub struct CommunityDmPolicyPatch {
    /// Replace `dm_1_1_enabled` when `Some`.
    pub dm_1_1_enabled: Option<bool>,
    /// Replace `dm_group_enabled` when `Some`.
    pub dm_group_enabled: Option<bool>,
    /// Replace or clear `dm_group_max_identities`.
    pub dm_group_max_identities: Option<Option<i32>>,
    /// Replace or clear `dm_group_credit_limit`.
    pub dm_group_credit_limit: Option<Option<i32>>,
    /// Replace or clear `dm_group_credit_period`.
    pub dm_group_credit_period: Option<Option<String>>,
}

impl CommunityDmPolicyPatch {
    /// Whether this patch would change any column.
    pub fn is_empty(&self) -> bool {
        self.dm_1_1_enabled.is_none()
            && self.dm_group_enabled.is_none()
            && self.dm_group_max_identities.is_none()
            && self.dm_group_credit_limit.is_none()
            && self.dm_group_credit_period.is_none()
    }
}

/// Resolve the configured max identities, falling back to the legacy cap of 9.
pub fn effective_dm_max_identities(configured: Option<i32>) -> usize {
    configured
        .filter(|&n| n >= 2)
        .map(|n| n as usize)
        .unwrap_or(LEGACY_DM_MAX_IDENTITIES)
}

/// Load the community's DM policy, or defaults if the row is missing.
pub async fn get_community_dm_policy(
    pool: &PgPool,
    community_id: CommunityId,
) -> Result<CommunityDmPolicy> {
    let row = sqlx::query(
        r#"
        SELECT dm_1_1_enabled,
               dm_group_enabled,
               dm_group_max_identities,
               dm_group_credit_limit,
               dm_group_credit_period
        FROM communities
        WHERE id = $1
        "#,
    )
    .bind(community_id.as_uuid())
    .fetch_optional(pool)
    .await?;

    let Some(row) = row else {
        return Ok(CommunityDmPolicy::default());
    };

    Ok(CommunityDmPolicy {
        dm_1_1_enabled: row.try_get("dm_1_1_enabled")?,
        dm_group_enabled: row.try_get("dm_group_enabled")?,
        dm_group_max_identities: row.try_get("dm_group_max_identities")?,
        dm_group_credit_limit: row.try_get("dm_group_credit_limit")?,
        dm_group_credit_period: row
            .try_get::<Option<String>, _>("dm_group_credit_period")?
            .filter(|s| !s.is_empty()),
    })
}

/// Apply a partial DM-policy update. Omitted fields are left unchanged.
pub async fn patch_community_dm_policy(
    pool: &PgPool,
    community_id: CommunityId,
    patch: &CommunityDmPolicyPatch,
) -> Result<CommunityDmPolicy> {
    sqlx::query(
        r#"
        UPDATE communities
        SET dm_1_1_enabled = COALESCE($2, dm_1_1_enabled),
            dm_group_enabled = COALESCE($3, dm_group_enabled),
            dm_group_max_identities = CASE WHEN $4 THEN $5 ELSE dm_group_max_identities END,
            dm_group_credit_limit = CASE WHEN $6 THEN $7 ELSE dm_group_credit_limit END,
            dm_group_credit_period = CASE WHEN $8 THEN $9 ELSE dm_group_credit_period END
        WHERE id = $1
        "#,
    )
    .bind(community_id.as_uuid())
    .bind(patch.dm_1_1_enabled)
    .bind(patch.dm_group_enabled)
    .bind(patch.dm_group_max_identities.is_some())
    .bind(patch.dm_group_max_identities.flatten())
    .bind(patch.dm_group_credit_limit.is_some())
    .bind(patch.dm_group_credit_limit.flatten())
    .bind(patch.dm_group_credit_period.is_some())
    .bind(patch.dm_group_credit_period.clone().flatten())
    .execute(pool)
    .await?;

    get_community_dm_policy(pool, community_id).await
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn effective_max_uses_legacy_when_unset() {
        assert_eq!(effective_dm_max_identities(None), 9);
        assert_eq!(CommunityDmPolicy::default().effective_max_identities(), 9);
    }

    #[test]
    fn effective_max_uses_configured_value() {
        assert_eq!(effective_dm_max_identities(Some(3)), 3);
        assert_eq!(effective_dm_max_identities(Some(2)), 2);
        assert_eq!(effective_dm_max_identities(Some(9)), 9);
    }

    #[test]
    fn effective_max_rejects_sub_minimum_configured_values() {
        assert_eq!(effective_dm_max_identities(Some(1)), 9);
        assert_eq!(effective_dm_max_identities(Some(0)), 9);
        assert_eq!(effective_dm_max_identities(Some(-4)), 9);
    }

    #[test]
    fn empty_patch_is_detected() {
        assert!(CommunityDmPolicyPatch::default().is_empty());
        assert!(!CommunityDmPolicyPatch {
            dm_group_max_identities: Some(Some(3)),
            ..CommunityDmPolicyPatch::default()
        }
        .is_empty());
        assert!(!CommunityDmPolicyPatch {
            dm_group_max_identities: Some(None),
            ..CommunityDmPolicyPatch::default()
        }
        .is_empty());
    }

    #[test]
    fn default_allows_both_dm_types() {
        let policy = CommunityDmPolicy::default();
        assert!(policy.allows_open(2).is_ok());
        assert!(policy.allows_open(3).is_ok());
        assert!(policy.allows_message(2).is_ok());
        assert!(policy.allows_message(5).is_ok());
    }

    #[test]
    fn disabling_1_1_blocks_pairs_only() {
        let policy = CommunityDmPolicy {
            dm_1_1_enabled: false,
            ..CommunityDmPolicy::default()
        };
        assert!(policy
            .allows_open(2)
            .unwrap_err()
            .contains("private messages"));
        assert!(policy
            .allows_message(2)
            .unwrap_err()
            .contains("private messages"));
        assert!(policy.allows_open(3).is_ok());
        assert!(policy.allows_message(3).is_ok());
    }

    #[test]
    fn disabling_group_blocks_groups_only() {
        let policy = CommunityDmPolicy {
            dm_group_enabled: false,
            ..CommunityDmPolicy::default()
        };
        assert!(policy.allows_open(2).is_ok());
        assert!(policy.allows_message(2).is_ok());
        assert!(policy.allows_open(3).unwrap_err().contains("group DMs"));
        assert!(policy.allows_message(4).unwrap_err().contains("group DMs"));
    }

    #[test]
    fn boolean_patch_is_detected() {
        assert!(!CommunityDmPolicyPatch {
            dm_1_1_enabled: Some(false),
            ..CommunityDmPolicyPatch::default()
        }
        .is_empty());
        assert!(!CommunityDmPolicyPatch {
            dm_group_enabled: Some(false),
            ..CommunityDmPolicyPatch::default()
        }
        .is_empty());
    }
}
