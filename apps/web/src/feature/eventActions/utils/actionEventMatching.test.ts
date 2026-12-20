import { describe, expect, it } from "vitest";
import type { ActionContext, ActionEventRule } from "../types";
import type { Combatant, ActionEntry } from "@repo/domain";
import {
  evaluateActionCondition,
  findFiringActionEventRules,
  findMatchingActionEventRules,
} from "./actionEventMatching";

function makeCombatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: "combatant-1",
    name: "Aragorn",
    type: "player",
    initiative: 5,
    initiativeBonus: 0,
    hp: 10,
    maxHp: 20,
    tempHp: 0,
    armorClass: 16,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    turnOrder: 0,
    senses: [],
    ...overrides,
  };
}

function makeAction(overrides: Partial<ActionEntry> = {}): ActionEntry {
  return {
    name: "Feuertod",
    description: "Feuer-Schaden",
    ...overrides,
  };
}

function makeRule(overrides: Partial<ActionEventRule> = {}): ActionEventRule {
  return {
    id: "rule-1",
    name: "Feuertod-Regel",
    enabled: true,
    actionType: "action",
    actionName: "Feuertod",
    actions: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeContext(overrides: Partial<ActionContext> = {}): ActionContext {
  return {
    combatant: makeCombatant(),
    action: makeAction(),
    actionType: "action",
    ...overrides,
  };
}

describe("actionEventMatching", () => {
  it("should_match_enabled_global_rules_for_the_action_type_and_name", () => {
    const rules = [makeRule()];

    expect(findMatchingActionEventRules(rules, makeContext())).toEqual(rules);
  });

  it("should_ignore_disabled_rules", () => {
    const rules = [makeRule({ enabled: false })];

    expect(findMatchingActionEventRules(rules, makeContext())).toEqual([]);
  });

  it("should_ignore_rules_for_other_action_types_or_names", () => {
    const rules = [
      makeRule({ id: "bonus", actionType: "bonusAction" }),
      makeRule({ id: "other-name", actionName: "Angriff" }),
    ];

    expect(findMatchingActionEventRules(rules, makeContext())).toEqual([]);
  });

  it("should_only_match_scoped_rules_for_the_same_combatant", () => {
    const rules = [
      makeRule({ id: "other-combatant", combatantId: "combatant-2" }),
      makeRule({ id: "same-combatant", combatantId: "combatant-1" }),
    ];

    const result = findMatchingActionEventRules(rules, makeContext());

    expect(result.map((rule) => rule.id)).toEqual(["same-combatant"]);
  });

  it("should_evaluate_conditions_against_the_action_context", () => {
    const context = makeContext({
      combatant: makeCombatant({ hp: 8, maxHp: 20 }),
    });

    expect(
      evaluateActionCondition("combatant.hp < combatant.maxHp / 2", context),
    ).toBe(true);
    expect(
      evaluateActionCondition("combatant.hp > combatant.maxHp / 2", context),
    ).toBe(false);
  });

  it("should_treat_empty_conditions_as_true_and_errors_as_false", () => {
    const context = makeContext();

    expect(evaluateActionCondition(undefined, context)).toBe(true);
    expect(evaluateActionCondition("   ", context)).toBe(true);
    expect(evaluateActionCondition("this is not valid )", context)).toBe(false);
  });

  it("should_return_only_matching_rules_whose_condition_holds", () => {
    const rules = [
      makeRule({ id: "fires", condition: "combatant.hp > 0" }),
      makeRule({ id: "blocked", condition: "combatant.hp < 0" }),
      makeRule({ id: "disabled", enabled: false }),
    ];

    const result = findFiringActionEventRules(rules, makeContext());

    expect(result.map((rule) => rule.id)).toEqual(["fires"]);
  });
});