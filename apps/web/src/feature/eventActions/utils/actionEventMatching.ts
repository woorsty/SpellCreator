import type { ActionContext, ActionEventRule, ActionTargetType } from "../types";

/**
 * Returns the enabled rules that match the clicked action.
 *
 * A rule matches when:
 *  - it is enabled,
 *  - its `actionType` and `actionName` match the clicked action,
 *  - and either it is not scoped to a combatant (`combatantId` unset) or the
 *    combatant matches `combatantId`.
 */
export function findMatchingActionEventRules(
  rules: ActionEventRule[],
  context: ActionContext,
): ActionEventRule[] {
  return rules.filter(
    (rule) =>
      rule.enabled &&
      rule.actionType === context.actionType &&
      rule.actionName === context.action.name &&
      (rule.combatantId === undefined || rule.combatantId === context.combatant.id),
  );
}

/**
 * Evaluates a rule's condition (a JavaScript expression) against the action
 * context. Returns `true` when no condition is set. Evaluation errors are
 * treated as "condition not met" so a broken rule never fires unexpectedly.
 */
export function evaluateActionCondition(
  condition: string | undefined,
  context: ActionContext,
): boolean {
  if (!condition || condition.trim() === "") return true;
  try {
    // eslint-disable-next-line no-new-func
    const evaluate = new Function(
      "combatant",
      "action",
      "actionType",
      `"use strict"; return (${condition});`,
    ) as (
      combatant: ActionContext["combatant"],
      action: ActionContext["action"],
      actionType: ActionTargetType,
    ) => unknown;
    const result = evaluate(
      context.combatant,
      context.action,
      context.actionType,
    );
    return result === true;
  } catch {
    return false;
  }
}

/** Returns the matching rules whose condition currently holds. */
export function findFiringActionEventRules(
  rules: ActionEventRule[],
  context: ActionContext,
): ActionEventRule[] {
  return findMatchingActionEventRules(rules, context).filter((rule) =>
    evaluateActionCondition(rule.condition, context),
  );
}