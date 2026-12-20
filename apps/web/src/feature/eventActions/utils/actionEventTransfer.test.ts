import { describe, expect, it } from "vitest";
import type { ActionEventRule } from "../types";
import {
  mergeActionEventRules,
  parseActionEventsFile,
  serializeActionEvents,
} from "./actionEventTransfer";

function makeRule(overrides: Partial<ActionEventRule> = {}): ActionEventRule {
  return {
    id: "rule-1",
    name: "Feuertod",
    enabled: true,
    actionType: "action",
    actionName: "Feuertod",
    actions: [
      {
        type: "http.request",
        url: "https://example.com/feuertod",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: { damage: 40 },
      },
    ],
    condition: "combatant.hp > 0",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("actionEventTransfer", () => {
  it("should_round_trip_a_rule_through_json", () => {
    const rule = makeRule();
    const parsed = parseActionEventsFile(serializeActionEvents([rule]));

    expect(parsed).toEqual([rule]);
  });

  it("should_accept_a_bare_rule_array", () => {
    const rule = makeRule();

    expect(parseActionEventsFile(JSON.stringify([rule]))).toEqual([rule]);
  });

  it("should_fill_missing_ids_and_timestamps_and_default_enabled", () => {
    const parsed = parseActionEventsFile(
      JSON.stringify([
        {
          name: "Ohne Metadaten",
          actionType: "bonusAction",
          actionName: "Dodge",
          actions: [{ type: "custom", code: "return true;" }],
        },
      ]),
    );

    expect(parsed).toHaveLength(1);
    expect(parsed[0].id).toBeTruthy();
    expect(parsed[0].enabled).toBe(true);
    expect(Number.isNaN(Date.parse(parsed[0].createdAt))).toBe(false);
    expect(Number.isNaN(Date.parse(parsed[0].updatedAt))).toBe(false);
  });

  it("should_normalize_empty_combatant_and_condition_to_undefined", () => {
    const parsed = parseActionEventsFile(
      JSON.stringify([
        {
          ...makeRule(),
          combatantId: "",
          condition: null,
        },
      ]),
    );

    expect(parsed[0].combatantId).toBeUndefined();
    expect(parsed[0].condition).toBeUndefined();
  });

  it("should_generate_new_ids_for_duplicate_ids", () => {
    const first = makeRule({ id: "duplicate" });
    const second = makeRule({ id: "duplicate", name: "Zweites Event" });

    const parsed = parseActionEventsFile(
      JSON.stringify([first, second]),
    );

    expect(parsed).toHaveLength(2);
    expect(parsed[0].id).toBe("duplicate");
    expect(parsed[1].id).not.toBe("duplicate");
    expect(parsed[1].name).toBe("Zweites Event");
  });

  it("should_reject_invalid_json", () => {
    expect(() => parseActionEventsFile("{ not json")).toThrow(
      "kein gültiges JSON",
    );
  });

  it("should_reject_rules_without_a_name", () => {
    expect(() =>
      parseActionEventsFile(
        JSON.stringify([
          {
            actionType: "action",
            actionName: "Feuertod",
            actions: [],
          },
        ]),
      ),
    ).toThrow("hat keinen Namen");
  });

  it("should_reject_unknown_action_types", () => {
    expect(() =>
      parseActionEventsFile(
        JSON.stringify([
          makeRule({
            actions: [{ type: "unknown" } as never],
          }),
        ]),
      ),
    ).toThrow("ungültige Folgeschritte");
  });

  it("should_reject_newer_export_versions", () => {
    expect(() =>
      parseActionEventsFile(
        JSON.stringify({
          format: "spellcreator-action-events",
          version: 99,
          rules: [makeRule()],
        }),
      ),
    ).toThrow("neuere Version");
  });

  it("should_reject_unknown_formats", () => {
    expect(() =>
      parseActionEventsFile(
        JSON.stringify({
          format: "something-else",
          rules: [makeRule()],
        }),
      ),
    ).toThrow("unbekannten Format");
  });

  it("should_reject_empty_rule_lists", () => {
    expect(() => parseActionEventsFile("[]")).toThrow(
      "keine Aktions-Events",
    );
  });

  it("should_merge_by_id_and_append_new_rules", () => {
    const current = [
      makeRule({ id: "a", name: "A" }),
      makeRule({ id: "b", name: "B" }),
    ];
    const incoming = [
      makeRule({ id: "b", name: "B aktualisiert" }),
      makeRule({ id: "c", name: "C" }),
    ];

    expect(mergeActionEventRules(current, incoming)).toEqual([
      makeRule({ id: "a", name: "A" }),
      makeRule({ id: "b", name: "B aktualisiert" }),
      makeRule({ id: "c", name: "C" }),
    ]);
  });
});