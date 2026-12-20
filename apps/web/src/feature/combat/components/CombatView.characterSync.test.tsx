/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom" />

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
import { render, fireEvent, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import "@testing-library/jest-dom/vitest";
import React from "react";
import type { CombatState, Combatant, CharacterSheet } from "@repo/domain";
import {
  Alignment,
  AllSpecies,
  CharacterClassId,
  CreatureSize,
  CreatureType,
  OriginFeat,
} from "@repo/domain";

const { mockUseCombatStore, mockSaveCharacter, mockCalculateParameters } = vi.hoisted(() => ({
  mockUseCombatStore: vi.fn(),
  mockSaveCharacter: vi.fn(),
  mockCalculateParameters: vi.fn(),
}));

vi.mock("../combatStore", () => ({
  useCombatStore: (selector?: any) => {
    if (selector) return selector(mockUseCombatStore());
    return mockUseCombatStore();
  },
}));

vi.mock("@repo/domain", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@repo/domain")>();
  return {
    ...actual,
    CharacterService: {
      saveCharacter: mockSaveCharacter,
      calculateParameters: mockCalculateParameters,
      getEmptyCharacter: vi.fn(() => ({ name: "", level: 1 })),
    },
  };
});

vi.mock("@repo/i18n", () => ({
  Translator: class {
    translate(key: string) {
      return key;
    }
  },
  translate: (key: string) => key,
}));

vi.mock("../../../feature/character/step-registry", () => ({
  stepRegistry: {
    [0]: ({ character, updateField }: {
      character: CharacterSheet;
      updateField: (field: string, value: unknown) => void;
    }) => (
      <input
        aria-label="name"
        value={character.name}
        onChange={(e) => updateField("name", e.target.value)}
      />
    ),
  },
}));

import { CombatView } from "./CombatView";
import { CharacterEditDialog } from "./CharacterEditDialog";

function makeCombat(overrides: Partial<CombatState> = {}): CombatState {
  return {
    id: "combat-1",
    name: "Testkampf",
    status: "active",
    round: 1,
    currentTurnIndex: 0,
    combatants: [
      {
        id: "c-1",
        name: "Aragorn",
        type: "player",
        initiative: 15,
        initiativeBonus: 2,
        hp: 30,
        maxHp: 30,
        tempHp: 0,
        armorClass: 16,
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
        skills: [{ name: "athletics", bonus: 5 }],
        senses: [],
        damageVulnerabilities: [],
        damageResistances: [],
        damageImmunities: [],
        conditionImmunities: [],
        languages: ["Gemein"],
        traits: [],
        actions: [],
        bonusActions: [],
        legendaryActions: [],
        mythicActions: [],
      },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function makeCharacterSheet(overrides: Partial<CharacterSheet> = {}): CharacterSheet {
  return {
    name: "Aragorn",
    background: {
      id: "noble",
      attributes: [],
      feat: OriginFeat.SKILLED,
      skillProficiencies: [],
      toolProficiencies: [],
      equipment: [],
    },
    size: CreatureSize.MEDIUM,
    characterClass: {
      id: CharacterClassId.FIGHTER,
      equipment: [],
      features: [],
      hitDice: 10,
      primaryAbility: [],
      proficiencies: { armor: [], skillNumber: 0, skills: [], weapons: [] },
      savingThrows: [],
      subclasses: [],
    },
    species: {
      id: AllSpecies.HUMAN,
      creature_type: CreatureType.HUMANOID,
      speed: 9,
      size: [CreatureSize.MEDIUM],
      feats: [],
    },
    subclass: null,
    level: 5,
    xp: 6500,
    armorClass: 16,
    currentHitpoints: 45,
    temporaryHitpoints: 0,
    maxHitpoints: 45,
    spentHitDice: 0,
    hitDiceValue: 10,
    successDeathSaves: 0,
    failedDeathSaves: 0,
    proficiencyBonus: 3,
    attributes: {
      strength: { value: 16, proficiency: true, skills: { athletics: { proficiency: true, expertise: false, modifier: 5 } } },
      dexterity: { value: 14, proficiency: false, skills: { acrobatics: { proficiency: false, expertise: false, modifier: 2 }, stealth: { proficiency: false, expertise: false, modifier: 2 }, sleightOfHand: { proficiency: false, expertise: false, modifier: 2 } } },
      constitution: { value: 14, proficiency: true, skills: {} },
      intelligence: { value: 10, proficiency: false, skills: { arcana: { proficiency: false, expertise: false, modifier: 0 }, history: { proficiency: false, expertise: false, modifier: 0 }, investigation: { proficiency: false, expertise: false, modifier: 0 }, nature: { proficiency: false, expertise: false, modifier: 0 }, religion: { proficiency: false, expertise: false, modifier: 0 } } },
      wisdom: { value: 12, proficiency: false, skills: { animalHandling: { proficiency: false, expertise: false, modifier: 1 }, insight: { proficiency: false, expertise: false, modifier: 1 }, medicine: { proficiency: false, expertise: false, modifier: 1 }, perception: { proficiency: false, expertise: false, modifier: 1 }, survival: { proficiency: false, expertise: false, modifier: 1 } } },
      charisma: { value: 13, proficiency: false, skills: { deception: { proficiency: false, expertise: false, modifier: 1 }, intimidation: { proficiency: false, expertise: false, modifier: 1 }, performance: { proficiency: false, expertise: false, modifier: 1 }, persuasion: { proficiency: false, expertise: false, modifier: 1 } } },
    },
    feats: [],
    heroicInspiration: false,
    armorTraining: { light: false, medium: false, heavy: false, shield: false },
    weaponTraining: { finesse: false, light: false, martial: false, simple: false },
    toolProficiencies: [],
    initiative: 2,
    passivePerception: 11,
    attacks: [],
    spellSaveDC: 0,
    spellAttackBonus: 0,
    spellSlots: { total: [], used: {} },
    preparedSpells: [],
    appearance: "",
    story: "",
    alignment: Alignment.TRUE_NEUTRAL,
    languages: ["Gemein"],
    equipment: [],
    attunedMagicItems: { "0": "", "1": "", "2": "" },
    coins: { copper: 0, silver: 0, electrum: 0, gold: 0, platinum: 0 },
    notes: "",
    ...overrides,
  };
}

describe("CombatView - character edit sync", () => {
  const onUpdateCombatant = vi.fn().mockResolvedValue(undefined);
  const onFetchCreatures = vi.fn().mockResolvedValue([makeCharacterSheet()]);

  beforeEach(() => {
    vi.clearAllMocks();
    mockSaveCharacter.mockResolvedValue(undefined);
    mockCalculateParameters.mockImplementation((c) => {
      c.initiative = 2;
      c.spellAttackBonus = 5;
      c.spellSaveDC = 13;
    });
    mockUseCombatStore.mockReturnValue({
      currentCombat: makeCombat(),
      updateCombatant: onUpdateCombatant,
      fetchCreatures: onFetchCreatures,
      creatures: [makeCharacterSheet()],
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
      saveEncounter: vi.fn(),
      fetchEncounters: vi.fn(),
      encounters: [],
      encountersLoading: false,
      encountersError: null,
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

  it("should_update_player_combatant_when_character_saved", async () => {
    render(
      <MemoryRouter>
        <CombatView combat={makeCombat()} />
      </MemoryRouter>,
    );

    // Open edit dialog via the pencil button in players tab
    // First switch to players tab - use the tab button specifically
    const playersTab = screen.getByRole("button", { name: "Spieler" });
    fireEvent.click(playersTab);

    // Click the edit button (pencil) for Aragorn
    const editButton = screen.getByLabelText(/Charakter Aragorn bearbeiten/i);
    fireEvent.click(editButton);

    // CharacterEditDialog should be open
    await waitFor(() => expect(screen.getByText(/Aragorn bearbeiten/i)).toBeTruthy());

    // Save the character
    const saveButton = Array.from(screen.getAllByRole("button")).find(
      (b) => /speichern/i.test(b.textContent ?? "") && !/speichere/i.test(b.textContent ?? ""),
    );
    expect(saveButton).toBeDefined();
    fireEvent.click(saveButton!);

    // Wait for the async save and sync
    await waitFor(() => expect(mockSaveCharacter).toHaveBeenCalledTimes(1));

    // updateCombatant should have been called with the patch (preserving runtime fields)
    await waitFor(() => expect(onUpdateCombatant).toHaveBeenCalledTimes(1));
    const [combatantId, patch] = onUpdateCombatant.mock.calls[0];
    expect(combatantId).toBe("c-1");
    // Runtime fields should NOT be in the patch
    expect(patch).not.toHaveProperty("hp");
    expect(patch).not.toHaveProperty("tempHp");
    expect(patch).not.toHaveProperty("conditions");
    expect(patch).not.toHaveProperty("isDead");
    expect(patch).not.toHaveProperty("initiative");
    expect(patch).not.toHaveProperty("turnOrder");
    // Static sheet fields SHOULD be in the patch
    expect(patch).toHaveProperty("maxHp", 45);
    expect(patch).toHaveProperty("armorClass", 16);
  });

  it("should_not_update_npc_combatants_when_character_saved", async () => {
    const combatWithNpc = makeCombat({
      combatants: [
        { ...makeCombat().combatants[0], type: "npc", name: "Orc" }, // Different name, NPC type
      ],
    });

    mockUseCombatStore.mockReturnValue({
      currentCombat: combatWithNpc,
      updateCombatant: onUpdateCombatant,
      fetchCreatures: onFetchCreatures,
      creatures: [makeCharacterSheet({ name: "Orc" })],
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
      saveEncounter: vi.fn(),
      fetchEncounters: vi.fn(),
      encounters: [],
      encountersLoading: false,
      encountersError: null,
      importBundle: vi.fn(),
      reorderInitiative: vi.fn(),
      pendingInitiative: null,
      submitInitiative: vi.fn(),
      cancelInitiative: vi.fn(),
    });

    render(
      <MemoryRouter>
        <CombatView combat={combatWithNpc} />
      </MemoryRouter>,
    );

    // No "Spieler" tab since no player combatants - no edit button for player characters
    expect(screen.queryByLabelText(/Charakter Aragorn bearbeiten/i)).toBeNull();

    // updateCombatant should NOT have been called
    expect(onUpdateCombatant).not.toHaveBeenCalled();
  });
});