/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import "@testing-library/jest-dom/vitest";
import React from "react";
import type { CombatState, Combatant } from "@repo/domain";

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
    languages: ["common", "orc"],
    traits: [],
    actions: [
      {
        name: "Brandstich",
        description: "1W8",
        damageType: "fire",
      },
    ],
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
      <Routes>
        <Route path="/combat" element={<CombatView combat={combat} />} />
        <Route path="/" element={<div>Startseite</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CombatView detail display", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCombatStore.mockReturnValue({
      currentCombat: makeCombat([]),
      updateCombatant: vi.fn().mockResolvedValue(undefined),
      fetchCreatures: vi.fn().mockResolvedValue(undefined),
      creatures: [],
      creaturesLoading: false,
      creaturesError: null,
      nextTurn: vi.fn(),
      previousTurn: vi.fn(),
      startCombat: vi.fn(),
      pauseCombat: vi.fn(),
      resumeCombat: vi.fn(),
      setInitiative: vi.fn(),
      changeHp: vi.fn(),
      addCombatant: vi.fn(),
      addCombatants: vi.fn(),
      addMonsterToCombat: vi.fn(),
      fetchMonsters: vi.fn(),
      monsters: [],
      monstersLoading: false,
      deleteMonster: vi.fn(),
      encounters: [],
      fetchEncounters: vi.fn(),
      saveEncounter: vi.fn(),
      deleteEncounter: vi.fn(),
      importBundle: vi.fn(),
      reorderInitiative: vi.fn(),
      pendingInitiative: null,
      submitInitiative: vi.fn(),
      cancelInitiative: vi.fn(),
    });
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("should_show_back_button_and_navigate_to_start_page", async () => {
    renderCombat(makeCombat([makeCombatant()]));

    const backButton = await screen.findByRole("button", {
      name: "Zur Startseite",
    });
    fireEvent.click(backButton);

    await waitFor(() => expect(screen.getByText("Startseite")).toBeTruthy());
  });

  it("should_show_passive_perception_and_movement_rate_in_details", async () => {
    renderCombat(makeCombat([makeCombatant()]));

    await waitFor(() =>
      expect(screen.getByText("Passive Wahrnehmung")).toBeTruthy(),
    );
    expect(screen.getByText("17")).toBeTruthy();
    expect(screen.getByText(/9 m/)).toBeTruthy();
  });

  it("should_translate_languages_and_show_action_damage_type", async () => {
    renderCombat(makeCombat([makeCombatant()]));

    await waitFor(() => expect(screen.getByText(/Sprachen:/)).toBeTruthy());
    // "common" -> "Gemeinsprache", "orc" -> "Orkisch"
    expect(screen.getByText(/Gemeinsprache, Orkisch/)).toBeTruthy();

    // Action name "Brandstich" does not contain "Feuer", so this matches the
    // translated damage type "(Feuer)" only.
    expect(screen.getByText("Brandstich")).toBeTruthy();
    expect(screen.getByText("(Feuer)")).toBeTruthy();
  });

  it("should_show_initiative_with_sign_for_positive_and_negative", async () => {
    renderCombat(
      makeCombat([
        makeCombatant({ id: "c-pos", name: "Positiv", initiative: 7 }),
        makeCombatant({ id: "c-neg", name: "Negativ", initiative: -4 }),
      ]),
    );

    await waitFor(() =>
      expect(screen.getAllByText("Positiv").length).toBeGreaterThan(0),
    );
    // Active combatant (initiative 7) shows "+7" in the detail panel and card.
    expect(screen.getAllByText("+7").length).toBeGreaterThan(0);
    // The negative combatant shows "-4" (card badge; not the selected detail).
    expect(screen.getAllByText("-4").length).toBeGreaterThan(0);
  });
});