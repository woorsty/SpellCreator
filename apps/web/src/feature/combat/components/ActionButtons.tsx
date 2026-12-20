import React from "react";
import type { ActionEntry, Combatant } from "@repo/domain";
import { translate } from "@repo/i18n";
import type {
  ActionEventRule,
  ActionTargetType,
} from "../../eventActions/types";
import { Button } from "../../../component/ui/Button";

type ActionButtonsProps = {
  combatant: Combatant;
  rules: ActionEventRule[];
  onAction: (action: ActionEntry, actionType: ActionTargetType) => void;
};

const groups: {
  type: ActionTargetType;
  label: string;
  getActions: (combatant: Combatant) => ActionEntry[];
}[] = [
  {
    type: "action",
    label: "Aktionen",
    getActions: (combatant) => combatant.actions ?? [],
  },
  {
    type: "bonusAction",
    label: "Bonusaktionen",
    getActions: (combatant) => combatant.bonusActions ?? [],
  },
  {
    type: "legendaryAction",
    label: "Legendarische Aktionen",
    getActions: (combatant) => combatant.legendaryActions ?? [],
  },
];

function getActionEventState(
  rules: ActionEventRule[],
  combatant: Combatant,
  action: ActionEntry,
  actionType: ActionTargetType,
) {
  const matching = rules.filter(
    (rule) =>
      rule.actionType === actionType &&
      rule.actionName === action.name &&
      (rule.combatantId === undefined || rule.combatantId === combatant.id),
  );

  return {
    exists: matching.length > 0,
    enabled: matching.some((rule) => rule.enabled),
  };
}

export function ActionButtons({
  combatant,
  rules,
  onAction,
}: ActionButtonsProps) {
  return (
    <div className="space-y-3">
      {groups.map((group) => {
        const actions = group.getActions(combatant);
        if (actions.length === 0) return null;
        return (
          <div key={group.type} className="space-y-2">
            <div className="text-xs font-semibold text-text-muted uppercase tracking-wide">
              {group.label}
            </div>
            <div className="flex flex-wrap gap-2">
              {actions.map((action, index) => {
                const eventState = getActionEventState(
                  rules,
                  combatant,
                  action,
                  group.type,
                );
                const eventTitle = eventState.exists
                  ? eventState.enabled
                    ? "Aktions-Event vorhanden"
                    : "Aktions-Event vorhanden (inaktiv)"
                  : undefined;

                return (
                  <Button
                    key={`${group.type}-${action.name}-${index}`}
                    variant="secondary"
                    size="sm"
                    title={action.description}
                    aria-label={`${group.label} ausführen: ${action.name}${
                      eventState.exists
                        ? eventState.enabled
                          ? " (Aktions-Event vorhanden)"
                          : " (Aktions-Event vorhanden, inaktiv)"
                        : ""
                    }`}
                    onClick={() => onAction(action, group.type)}
                    className="w-full items-start text-left h-auto whitespace-normal"
                  >
                    <span className="min-w-0 flex-1">
                      {eventState.exists ? (
                        <span
                          className={`mr-1 text-sm ${
                            eventState.enabled
                              ? "text-warning"
                              : "text-text-muted"
                          }`}
                          title={eventTitle}
                          aria-hidden="true"
                        >
                          ⚡
                        </span>
                      ) : null}
                      <span className="font-medium text-text">
                        {action.name}
                        {action.damageType ? (
                          <span className="text-text-muted text-xs ml-1">
                            ({translate(`damage_type.${action.damageType}`)})
                          </span>
                        ) : null}
                      </span>
                      {action.description ? (
                        <span className="text-text-muted text-xs mt-1 block">
                          {action.description}
                        </span>
                      ) : null}
                    </span>
                  </Button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
