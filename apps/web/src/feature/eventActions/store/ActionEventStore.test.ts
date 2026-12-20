import { beforeEach, describe, expect, it } from "vitest";
import type { ActionEventRule } from "../types";
import { useActionEventStore } from "./ActionEventStore";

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
      },
    ],
    condition: "combatant.hp > 0",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
    ...overrides,
  };
}

describe("ActionEventStore importRules", () => {
  beforeEach(() => {
    localStorage.clear();
    useActionEventStore.setState({ rules: [], loading: false, error: null });
  });

  it("should_replace_all_rules_in_replace_mode", () => {
    useActionEventStore.setState({
      rules: [makeRule({ id: "old" }), makeRule({ id: "old-2", name: "Alt" })],
    });

    const imported = makeRule({ id: "new" });
    useActionEventStore.getState().importRules([imported], "replace");

    expect(useActionEventStore.getState().rules).toEqual([imported]);
  });

  it("should_merge_by_id_and_append_new_rules_in_merge_mode", () => {
    useActionEventStore.setState({
      rules: [
        makeRule({ id: "a", name: "A" }),
        makeRule({ id: "b", name: "B" }),
      ],
    });

    useActionEventStore
      .getState()
      .importRules(
        [
          makeRule({ id: "b", name: "B aktualisiert" }),
          makeRule({ id: "c", name: "C" }),
        ],
        "merge",
      );

    expect(useActionEventStore.getState().rules).toEqual([
      makeRule({ id: "a", name: "A" }),
      makeRule({ id: "b", name: "B aktualisiert" }),
      makeRule({ id: "c", name: "C" }),
    ]);
  });

  it("should_clear_all_rules_when_replacing_with_an_empty_list", () => {
    useActionEventStore.setState({ rules: [makeRule()] });

    useActionEventStore.getState().importRules([], "replace");

    expect(useActionEventStore.getState().rules).toEqual([]);
  });
});