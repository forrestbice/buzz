import * as React from "react";

import type { DmCreditPeriod } from "@/shared/api/communityDmPolicy";
import { validateCreditDraft } from "@/shared/api/communityDmPolicy";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Input } from "@/shared/ui/input";
import { ChevronDown } from "lucide-react";

const PERIOD_OPTIONS: { label: string; value: DmCreditPeriod }[] = [
  { label: "Day", value: "day" },
  { label: "Week", value: "week" },
  { label: "Month", value: "month" },
];

export type DmCreditsValue = {
  limit: number | null;
  period: DmCreditPeriod | null;
};

export function DmCreditsFields({
  disabled = false,
  onChange,
  onSave,
  saving = false,
  value,
}: {
  disabled?: boolean;
  onChange: (next: DmCreditsValue) => void;
  onSave?: () => void;
  saving?: boolean;
  value: DmCreditsValue;
}) {
  const error = validateCreditDraft(value.limit, value.period);
  const periodLabel =
    PERIOD_OPTIONS.find((option) => option.value === value.period)?.label ??
    "Choose period";
  const unlimited = value.limit == null;

  return (
    <div className="space-y-3" data-testid="dm-credits-fields">
      <div>
        <p className="text-sm font-medium">Group DM credits</p>
        <p className="text-xs text-muted-foreground">
          Each group DM message (more than two people) spends one credit for
          the sender. 1:1 DMs are free. Leave blank for unlimited.
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-32 flex-1 space-y-1">
          <span className="text-xs text-muted-foreground">
            Messages per person
          </span>
          <Input
            data-testid="dm-credits-limit"
            disabled={disabled}
            inputMode="numeric"
            min={1}
            onChange={(event) => {
              const raw = event.target.value.trim();
              if (raw === "") {
                onChange({ limit: null, period: null });
                return;
              }
              const parsed = Number.parseInt(raw, 10);
              onChange({
                limit: Number.isFinite(parsed) ? parsed : null,
                period: value.period ?? "week",
              });
            }}
            placeholder="Unlimited"
            type="number"
            value={value.limit ?? ""}
          />
        </label>
        <div className="space-y-1">
          <span className="text-xs text-muted-foreground">Period</span>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                className="min-w-28 justify-between"
                data-testid="dm-credits-period"
                disabled={disabled || unlimited}
                type="button"
                variant="outline"
              >
                {unlimited ? "—" : periodLabel}
                <ChevronDown className="h-4 w-4 opacity-60" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuRadioGroup
                onValueChange={(next) =>
                  onChange({
                    limit: value.limit,
                    period: next as DmCreditPeriod,
                  })
                }
                value={value.period ?? ""}
              >
                {PERIOD_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                  >
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        {onSave ? (
          <Button
            data-testid="dm-credits-save"
            disabled={disabled || saving || error != null}
            onClick={onSave}
            type="button"
          >
            {saving ? "Saving…" : "Save credits"}
          </Button>
        ) : null}
      </div>
      {error === "limit-not-positive" ? (
        <p className="text-xs text-destructive">
          Credit limit must be at least 1, or blank for unlimited.
        </p>
      ) : null}
      {error === "period-required" ? (
        <p className="text-xs text-destructive">
          Choose a period when a credit limit is set.
        </p>
      ) : null}
    </div>
  );
}
