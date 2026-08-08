//! Group-DM message credit enforcement.
//!
//! When a community sets `dm_group_credit_limit` + `dm_group_credit_period`,
//! each successful group-DM message send (channel_type `dm`, >2 identities)
//! consumes one credit for the sender. 1:1 DMs are free. Unlimited when the
//! limit is `NULL`.

use std::sync::Arc;

use buzz_auth::{dm_credit_key, dm_credit_window_secs};
use buzz_core::kind::{KIND_STREAM_MESSAGE, KIND_STREAM_MESSAGE_V2};
use buzz_core::tenant::TenantContext;
use buzz_db::channel::ChannelRecord;
use nostr::PublicKey;

use crate::handlers::ingest::IngestError;
use crate::state::AppState;

/// Kinds that count as a "message send" for group-DM credits.
pub(crate) fn is_credit_counted_kind(kind: u32) -> bool {
    kind == KIND_STREAM_MESSAGE || kind == KIND_STREAM_MESSAGE_V2
}

/// Whether this channel + member count is a group DM (credits apply).
pub(crate) fn is_group_dm(channel_type: &str, member_count: i64) -> bool {
    channel_type == "dm" && member_count > 2
}

/// Charge one group-DM credit for `sender` if the community enforces a limit.
///
/// No-ops for non-DM channels, 1:1 DMs, and unlimited policy. Redis errors
/// fail closed: a configured limit must not silently become unlimited.
pub(crate) async fn enforce_group_dm_credits(
    tenant: &TenantContext,
    state: &Arc<AppState>,
    sender: &PublicKey,
    channel: &ChannelRecord,
) -> Result<(), IngestError> {
    if channel.channel_type != "dm" {
        return Ok(());
    }

    let policy = state
        .db
        .get_community_dm_policy(tenant.community())
        .await
        .map_err(|e| {
            IngestError::Internal(format!("error: internal error loading DM policy: {e}"))
        })?
        .unwrap_or_default();

    let Some(limit) = policy.dm_group_credit_limit else {
        return Ok(());
    };
    let Some(period) = policy.dm_group_credit_period.as_deref() else {
        return Ok(());
    };
    let Some(window_secs) = dm_credit_window_secs(period) else {
        return Err(IngestError::Internal(format!(
            "error: invalid dm_group_credit_period configured: {period}"
        )));
    };
    let limit = u64::try_from(limit)
        .map_err(|_| IngestError::Internal("error: dm_group_credit_limit out of range".into()))?;

    let member_count = state
        .db
        .get_member_count(tenant.community(), channel.id)
        .await
        .map_err(|e| {
            IngestError::Internal(format!("error: internal error counting DM members: {e}"))
        })?;
    if !is_group_dm(&channel.channel_type, member_count) {
        return Ok(());
    }

    let key = dm_credit_key(&tenant.community().to_string(), period, &sender.to_hex());
    let result = state
        .admission_rate_limiter
        .check_and_increment_key(&key, window_secs, limit)
        .await
        .map_err(|e| {
            IngestError::Internal(format!("error: internal error checking DM credits: {e}"))
        })?;

    if result.allowed {
        return Ok(());
    }

    Err(IngestError::Rejected(format!(
        "restricted: group DM credit limit reached ({limit} messages per {period}; resets in {}s). Use a channel instead.",
        result.reset_in_secs
    )))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn credit_kinds_are_stream_messages_only() {
        assert!(is_credit_counted_kind(KIND_STREAM_MESSAGE));
        assert!(is_credit_counted_kind(KIND_STREAM_MESSAGE_V2));
        assert!(!is_credit_counted_kind(7)); // reaction
        assert!(!is_credit_counted_kind(40003)); // edit
        assert!(!is_credit_counted_kind(5)); // deletion
    }

    #[test]
    fn group_dm_requires_dm_type_and_more_than_two_identities() {
        assert!(!is_group_dm("dm", 1));
        assert!(!is_group_dm("dm", 2));
        assert!(is_group_dm("dm", 3));
        assert!(is_group_dm("dm", 9));
        assert!(!is_group_dm("stream", 5));
        assert!(!is_group_dm("forum", 3));
    }
}
