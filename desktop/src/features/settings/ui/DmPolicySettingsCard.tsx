import { DmMaxIdentitiesField } from "./DmMaxIdentitiesField";
import { SettingsSectionHeader } from "./SettingsSectionHeader";

/**
 * Communities → DM policy settings shell.
 *
 * Intern C owns enable toggles (`dm_1_1_enabled` / `dm_group_enabled`) and
 * this card. Intern B mounts `DmCreditsFields` here. Intern A lands the max
 * identities field below; import that component rather than inlining it.
 */
export function DmPolicySettingsCard() {
  return (
    <section className="space-y-6" data-testid="dm-policy-settings">
      <SettingsSectionHeader
        description="Limit private messages so people use channels. These settings apply to this community."
        title="DM policy"
      />
      {/* Intern C: 1:1 / group DM enable toggles */}
      <DmMaxIdentitiesField />
      {/* Intern B: DmCreditsFields */}
    </section>
  );
}
