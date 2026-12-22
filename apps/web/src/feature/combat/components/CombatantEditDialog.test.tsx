import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import type { Combatant, CharacterSheet } from "@repo/domain";
import { CharacterService } from "@repo/domain";

const mockUpdateCombatant = vi.fn();
const mockUpdateMonster = vi.fn();
const mockSaveMonster = vi.fn();
const mockFetchCreatures = vi.fn();
const mockUseCombatStore = vi.fn();

const { mockCharacterPatch } = vi.hoisted(() => ({
  mockCharacterPatch: { maxHitpoints: 50, armorClass: 18 },
}));

vi.mock("../combatStore", () => ({
  useCombatStore: (selector?: any) => {
    const state = mockUseCombatStore();
    return selector ? selector(state) : state;
  },
}));

vi.mock("./CharacterEditDialog", () => ({
  CharacterEditDialog: ({ character, onSaved }: any) => (
    <div>
      <span>Character:{character.name}</span>
      <button onClick={() => onSaved({ ...character, ...mockCharacterPatch })}>
        Save character
      </button>
    </div>
  ),
}));

vi.mock("./MonsterEditModal", () => ({
  MonsterEditModal: ({ monster, onSave }: any) => (
    <div>
      <span>Monster:{monster.name}</span>
      <button
        onClick={() => onSave({ ...monster, maxHp: 30, armorClass: 18 })}
      >
        Save monster
      </button>
    </div>
  ),
}));

import { CombatantEditDialog } from "./CombatantEditDialog";

function makeCharacterSheet(
  overrides: Partial<CharacterSheet> = {},
): CharacterSheet {
  return { ...CharacterService.getEmptyCharacter(), ...overrides };
}

function makeCombatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: "c-1",
    name: "Goblin",
    type: "monster",
    initiative: 10,
    hp: 3,
    maxHp: 7,
    tempHp: 0,
    armorClass: 15,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    turnOrder: 0,
    ...overrides,
  } as Combatant;
}

describe("CombatantEditDialog", () => {
  beforeEach(() => {
    mockUpdateCombatant.mockReset();
    mockUpdateMonster.mockReset();
    mockSaveMonster.mockReset();
    mockFetchCreatures.mockReset();
    mockUseCombatStore.mockReset();
    mockCharacterPatch.maxHitpoints = 50;
    mockCharacterPatch.armorClass = 18;
    mockUpdateCombatant.mockResolvedValue(undefined);
    mockUpdateMonster.mockResolvedValue(undefined);
    mockSaveMonster.mockResolvedValue(undefined);
    mockFetchCreatures.mockResolvedValue(undefined);
    document.body.innerHTML = "";
  });

  it("should_edit_player_via_character_dialog_and_sync_patch_without_runtime_fields", async () => {
    const character = makeCharacterSheet({
      name: "Aragorn",
      maxHitpoints: 45,
      armorClass: 16,
    });
    const combatant = makeCombatant({
      id: "c-1",
      name: "Aragorn",
      type: "player",
      hp: 30,
      maxHp: 45,
      conditions: [{ id: "cond-1", name: "Gefangen" }],
      initiative: 15,
    });

    mockUseCombatStore.mockReturnValue({
      creatures: [character],
      monsters: [],
      updateCombatant: mockUpdateCombatant,
      updateMonster: mockUpdateMonster,
      saveMonster: mockSaveMonster,
      fetchCreatures: mockFetchCreatures,
    });

    render(<CombatantEditDialog combatant={combatant} onClose={vi.fn()} />);

    expect(screen.getByText("Character:Aragorn")).toBeTruthy();
    fireEvent.click(screen.getByText("Save character"));

    await waitFor(() => expect(mockFetchCreatures).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockUpdateCombatant).toHaveBeenCalledTimes(1));

    const [id, patch] = mockUpdateCombatant.mock.calls[0];
    expect(id).toBe("c-1");
    expect(patch).toHaveProperty("maxHp", 50);
    expect(patch).toHaveProperty("armorClass", 18);
    expect(patch).not.toHaveProperty("hp");
    expect(patch).not.toHaveProperty("tempHp");
    expect(patch).not.toHaveProperty("conditions");
    expect(patch).not.toHaveProperty("isDead");
    expect(patch).not.toHaveProperty("initiative");
    expect(patch).not.toHaveProperty("turnOrder");
  });

  it("should_clamp_combatant_hp_when_new_max_hp_is_lower", async () => {
    const character = makeCharacterSheet({
      name: "Aragorn",
      maxHitpoints: 30,
      armorClass: 16,
    });
    const combatant = makeCombatant({
      id: "c-1",
      name: "Aragorn",
      type: "player",
      hp: 40,
      maxHp: 45,
    });

    mockCharacterPatch.maxHitpoints = 30;
    mockCharacterPatch.armorClass = 16;

    mockUseCombatStore.mockReturnValue({
      creatures: [character],
      monsters: [],
      updateCombatant: mockUpdateCombatant,
      updateMonster: mockUpdateMonster,
      saveMonster: mockSaveMonster,
      fetchCreatures: mockFetchCreatures,
    });

    render(<CombatantEditDialog combatant={combatant} onClose={vi.fn()} />);
    fireEvent.click(screen.getByText("Save character"));

    await waitFor(() => expect(mockUpdateCombatant).toHaveBeenCalledTimes(1));
    const [, patch] = mockUpdateCombatant.mock.calls[0];
    expect(patch).toHaveProperty("maxHp", 30);
    expect(patch).toHaveProperty("hp", 30);
  });

  it("should_edit_monster_via_monster_dialog_and_update_monster_and_combatant", async () => {
    const monster = makeCombatant({
      id: "m-1",
      name: "Goblin",
      type: "monster",
      maxHp: 7,
      armorClass: 15,
      source: "custom",
    });
    const combatant = makeCombatant({
      id: "c-1",
      name: "Goblin",
      type: "monster",
      hp: 3,
      maxHp: 7,
      conditions: [{ id: "cond-1", name: "Gift" }],
    });

    mockUseCombatStore.mockReturnValue({
      creatures: [],
      monsters: [monster],
      updateCombatant: mockUpdateCombatant,
      updateMonster: mockUpdateMonster,
      saveMonster: mockSaveMonster,
      fetchCreatures: mockFetchCreatures,
    });

    render(<CombatantEditDialog combatant={combatant} onClose={vi.fn()} />);

    expect(screen.getByText("Monster:Goblin")).toBeTruthy();
    fireEvent.click(screen.getByText("Save monster"));

    await waitFor(() => expect(mockUpdateMonster).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockUpdateCombatant).toHaveBeenCalledTimes(1));

    expect(mockUpdateMonster).toHaveBeenCalledWith(
      "Goblin",
      expect.objectContaining({ maxHp: 30, armorClass: 18 }),
    );

    const [id, patch] = mockUpdateCombatant.mock.calls[0];
    expect(id).toBe("c-1");
    expect(patch).toHaveProperty("armorClass", 18);
    expect(patch).toHaveProperty("maxHp", 30);
    expect(patch).not.toHaveProperty("hp");
    expect(patch).not.toHaveProperty("conditions");
    expect(patch).not.toHaveProperty("isDead");
    expect(patch).not.toHaveProperty("initiative");
  });

  it("should_save_unsaved_combatant_as_new_monster_and_update_combatant", async () => {
    const combatant = makeCombatant({
      id: "c-2",
      name: "Orc",
      type: "npc",
      maxHp: 15,
      armorClass: 13,
    });

    mockUseCombatStore.mockReturnValue({
      creatures: [],
      monsters: [],
      updateCombatant: mockUpdateCombatant,
      updateMonster: mockUpdateMonster,
      saveMonster: mockSaveMonster,
      fetchCreatures: mockFetchCreatures,
    });

    render(<CombatantEditDialog combatant={combatant} onClose={vi.fn()} />);

    expect(screen.getByText("Monster:Orc")).toBeTruthy();
    fireEvent.click(screen.getByText("Save monster"));

    await waitFor(() => expect(mockSaveMonster).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(mockUpdateCombatant).toHaveBeenCalledTimes(1));

    expect(mockUpdateMonster).not.toHaveBeenCalled();
    expect(mockSaveMonster).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Orc", maxHp: 30, armorClass: 18 }),
    );

    const [id, patch] = mockUpdateCombatant.mock.calls[0];
    expect(id).toBe("c-2");
    expect(patch).toHaveProperty("armorClass", 18);
    expect(patch).toHaveProperty("maxHp", 30);
    expect(patch).not.toHaveProperty("hp");
  });
});