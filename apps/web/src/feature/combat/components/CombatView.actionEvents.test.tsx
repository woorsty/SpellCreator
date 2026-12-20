/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "@testing-library/jest-dom/vitest";
import React from "react";
import type { CombatState, Combatant } from "@repo/domain";
import type { ActionEventRule } from "../../eventActions/types";
import { useActionEventStore } from "../../eventActions/store/ActionEventStore";

const { mockUseCombatStore } = vi.hoisted(() => ({
  mockUseCombatStore: vi.fn(),
}));

vi.mock("../combatStore", () => ({
  useCombatStore: (selector?: any) => {
    if (selector) return selector(mockUseCombatStore());
    return mockUseCombatStore();
  },
}));

import { CombatView } from "./CombatView";
import { ActionEventEditor } from "../../eventActions/components/ActionEventEditor";

function makeCombatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: "c-1",
    name: "Aragorn",
    type: "player",
    initiative: 5,
    initiativeBonus: 0,
    hp: 30,
    maxHp: 30,
    tempHp: 0,
    armorClass: 16,
    movementRate: 9,
    passivePerception: 17,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    turnOrder: 0,
    strength: 16,
    dexterity: 14,
    constitution: 14,
    intelligence: 10,
    wisdom: 12,
    charisma: 13,
    savingThrowStrength: 5,
    savingThrowDexterity: 4,
    savingThrowConstitution: 4,
    savingThrowIntelligence: 0,
    savingThrowWisdom: 3,
    savingThrowCharisma: 3,
    skills: [],
    senses: [],
    damageVulnerabilities: [],
    damageResistances: [],
    damageImmunities: [],
    conditionImmunities: [],
    languages: ["common"],
    traits: [],
    actions: [{ name: "Feuertod", description: "Feuer-Schaden", damageType: "fire" }],
    bonusActions: [],
    legendaryActions: [],
    mythicActions: [],
    ...overrides,
  };
}

function makeCombat(combatants: Combatant[]): CombatState {
  return {
    id: "combat-1",
    name: "Testkampf",
    status: "active",
    round: 1,
    currentTurnIndex: 0,
    combatants,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function renderCombat(combat: CombatState) {
  return render(
    <MemoryRouter initialEntries={["/combat"]}>
      <CombatView combat={combat} />
    </MemoryRouter>,
  );
}

function renderCombatWithRoutes(combat: CombatState) {
  return render(
    <MemoryRouter initialEntries={["/combat"]}>
      <Routes>
        <Route path="/combat" element={<CombatView combat={combat} />} />
        <Route
          path="/combat/event-actions/action-events/:id"
          element={<ActionEventEditor />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

function makeRule(overrides: Partial<ActionEventRule> = {}): ActionEventRule {
  return {
    id: "rule-1",
    name: "Feuertod-Regel",
    enabled: true,
    actionType: "action",
    actionName: "Feuertod",
    actions: [
      {
        type: "http.request",
        url: "https://example.com/feuertod",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: { event: "feuertod" },
      },
    ],
    condition: "combatant.hp > 0",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe("CombatView action events", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await useActionEventStore.persist.clearStorage();
    useActionEventStore.setState({ rules: [] });
    mockUseCombatStore.mockReturnValue({
      currentCombat: makeCombat([]),
      nextTurn: vi.fn(),
      previousTurn: vi.fn(),
      startCombat: vi.fn(),
      pauseCombat: vi.fn(),
      resumeCombat: vi.fn(),
      endCombat: vi.fn(),
      setInitiative: vi.fn(),
      changeHp: vi.fn(),
      updateCombatant: vi.fn(),
      addCombatant: vi.fn(),
      addCombatants: vi.fn(),
      removeCombatant: vi.fn(),
      fetchCreatures: vi.fn().mockResolvedValue(undefined),
      creatures: [],
      creaturesLoading: false,
      creaturesError: null,
      fetchMonsters: vi.fn().mockResolvedValue(undefined),
      monsters: [],
      monstersLoading: false,
      monstersError: null,
      fetchEncounters: vi.fn().mockResolvedValue(undefined),
      encounters: [],
      encountersLoading: false,
      encountersError: null,
      pendingInitiative: null,
      submitInitiative: vi.fn(),
      cancelInitiative: vi.fn(),
      applyCondition: vi.fn(),
      removeCondition: vi.fn(),
      setTempHp: vi.fn(),
      reorderInitiative: vi.fn(),
      saveEncounter: vi.fn(),
      deleteEncounter: vi.fn(),
      importBundle: vi.fn(),
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("should_fire_a_matching_rule_when_an_action_is_clicked", async () => {
    useActionEventStore.setState({ rules: [makeRule()] });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    renderCombat(makeCombat([makeCombatant()]));

    expect(screen.getByTitle("Aktions-Event vorhanden")).toBeTruthy();
    expect(screen.getByText("Feuer-Schaden")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Aktions-Events verwalten/ }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "https://example.com/feuertod",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    expect(
      await screen.findByText(/Aktion ausgelöst \(1 Regel\/Regeln\)/),
    ).toBeTruthy();
  });

  it("should_navigate_to_the_event_editor_when_editing_from_the_assignment_dialog", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ condition: "combatant.hp < 0" })],
    });

    renderCombatWithRoutes(makeCombat([makeCombatant()]));

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Im Event-Manager bearbeiten" }),
    );

    expect(await screen.findByText("Aktions-Event bearbeiten")).toBeTruthy();
  });

  it("should_delete_the_selected_rule_from_the_assignment_dialog", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ condition: "combatant.hp < 0" })],
    });
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);

    renderCombat(makeCombat([makeCombatant()]));

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    fireEvent.click(await screen.findByRole("button", { name: "Event löschen" }));

    await waitFor(() =>
      expect(useActionEventStore.getState().rules).toHaveLength(0),
    );
    await waitFor(() =>
      expect(
        screen.queryByText("Aktion zuweisen oder Bedingung anpassen"),
      ).toBeNull(),
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );
    expect(await screen.findByText("Aktions-Event erstellen")).toBeTruthy();

    confirmSpy.mockRestore();
  });

  it("should_open_a_creation_modal_when_no_rule_exists", async () => {
    renderCombat(makeCombat([makeCombatant()]));

    expect(screen.queryByTitle("Aktions-Event vorhanden")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    expect(
      await screen.findByText("Aktions-Event erstellen"),
    ).toBeTruthy();
    expect(
      screen.getByPlaceholderText("z. B. Feuertod bei Feuertod-Aktion"),
    ).toBeTruthy();
  });

  it("should_create_an_action_event_in_the_modal_and_fire_it", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    renderCombat(makeCombat([makeCombatant()]));

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    fireEvent.change(
      screen.getByPlaceholderText("z. B. Feuertod bei Feuertod-Aktion"),
      { target: { value: "Feuertod-Event" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "+ Aktion hinzufügen" }));
    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "http.request" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Hinzufügen" }));

    fireEvent.change(
      screen.getByPlaceholderText("https://api.example.com/webhook"),
      { target: { value: "https://example.com/feuertod" } },
    );
    fireEvent.change(
      screen.getByPlaceholderText("combatant.hp < combatant.maxHp / 2"),
      { target: { value: "combatant.hp > 0" } },
    );
    fireEvent.click(
      screen.getByRole("button", { name: /Event speichern und ausführen/ }),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "https://example.com/feuertod",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    await waitFor(() =>
      expect(screen.queryByText("Aktions-Event erstellen")).toBeNull(),
    );
  });

  it("should_show_a_disabled_event_icon_when_rule_is_disabled", async () => {
    useActionEventStore.setState({ rules: [makeRule({ enabled: false })] });

    renderCombat(makeCombat([makeCombatant()]));

    expect(
      screen.getByTitle("Aktions-Event vorhanden (inaktiv)"),
    ).toBeTruthy();
  });

  it("should_not_show_event_icon_for_another_combatant", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ combatantId: "other-combatant" })],
    });

    renderCombat(makeCombat([makeCombatant()]));

    expect(screen.queryByTitle("Aktions-Event vorhanden")).toBeNull();
  });

  it("should_open_the_assignment_dialog_when_the_condition_is_not_met", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ condition: "combatant.hp < 0" })],
    });

    renderCombat(makeCombat([makeCombatant()]));

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    expect(
      await screen.findByText("Aktion zuweisen oder Bedingung anpassen"),
    ).toBeTruthy();
    expect(screen.getByTitle("Aktions-Event vorhanden")).toBeTruthy();
    expect(
      screen.getByText(/Es gibt eine passende Regel, aber keine Bedingung/),
    ).toBeTruthy();
  });

  it("should_save_a_condition_and_fire_when_assigning_an_existing_rule", async () => {
    useActionEventStore.setState({
      rules: [makeRule({ condition: "combatant.hp < 0" })],
    });
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    renderCombat(makeCombat([makeCombatant()]));

    fireEvent.click(
      screen.getByRole("button", { name: /Aktionen ausführen: Feuertod/ }),
    );

    const conditionInput = await screen.findByPlaceholderText(
      "combatant.hp < combatant.maxHp / 2",
    );
    fireEvent.change(conditionInput, {
      target: { value: "combatant.hp > 0" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /Regel speichern und ausführen/ }),
    );

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        "https://example.com/feuertod",
        expect.objectContaining({ method: "POST" }),
      ),
    );
    await waitFor(() =>
      expect(
        screen.queryByText("Aktion zuweisen oder Bedingung anpassen"),
      ).toBeNull(),
    );
  });
});