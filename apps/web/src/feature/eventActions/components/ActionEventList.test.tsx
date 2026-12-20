import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ActionEventRule } from "../types";
import { useActionEventStore } from "../store/ActionEventStore";
import { ActionEventList } from "./ActionEventList";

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

function renderList() {
  return render(
    <MemoryRouter>
      <ActionEventList />
    </MemoryRouter>,
  );
}

function makeFile(json: string): File {
  const file = new File([json], "action-events.json", {
    type: "application/json",
  });
  Object.defineProperty(file, "text", {
    value: () => Promise.resolve(json),
  });
  return file;
}

describe("ActionEventList import/export", () => {
  beforeEach(() => {
    localStorage.clear();
    useActionEventStore.setState({ rules: [], loading: false, error: null });
  });

  it("should_merge_imported_rules_after_confirmation", async () => {
    useActionEventStore.setState({
      rules: [
        makeRule({ id: "a", name: "A" }),
        makeRule({ id: "b", name: "B" }),
      ],
    });

    renderList();

    const json = JSON.stringify({
      format: "spellcreator-action-events",
      version: 1,
      rules: [
        makeRule({ id: "b", name: "B aktualisiert" }),
        makeRule({ id: "c", name: "C" }),
      ],
    });

    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [makeFile(json)] },
    });

    expect(await screen.findByText("Event-Import")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Zusammenführen" }));

    await waitFor(() => {
      const rules = useActionEventStore.getState().rules;
      expect(rules.find((rule) => rule.id === "b")?.name).toBe(
        "B aktualisiert",
      );
      expect(rules.some((rule) => rule.id === "c")).toBe(true);
    });
  });

  it("should_show_an_error_for_invalid_files", async () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});

    renderList();

    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [makeFile("not json")] },
    });

    await waitFor(() => expect(alertSpy).toHaveBeenCalled());
    expect(alertSpy.mock.calls[0][0]).toContain("Import fehlgeschlagen");
  });

  it("should_replace_all_rules_after_confirmation", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ id: "a", name: "A" }), makeRule({ id: "b", name: "B" })],
    });

    renderList();

    const json = JSON.stringify({
      format: "spellcreator-action-events",
      version: 1,
      rules: [makeRule({ id: "new", name: "Neu" })],
    });

    fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, {
      target: { files: [makeFile(json)] },
    });

    expect(await screen.findByText("Event-Import")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Ersetzen" }));

    await waitFor(() => {
      expect(useActionEventStore.getState().rules).toEqual([
        makeRule({ id: "new", name: "Neu" }),
      ]);
    });
  });
});