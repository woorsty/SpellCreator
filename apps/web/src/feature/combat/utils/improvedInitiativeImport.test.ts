import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CharacterSheet, Combatant, Encounter } from "@repo/domain";
import {
  parseImprovedInitiative,
  serializeToImprovedInitiative,
} from "./improvedInitiativeImport";

function makeCharacter(overrides: Partial<CharacterSheet> = {}): CharacterSheet {
  return {
    name: "Testheld",
    background: { id: "noble", attributes: [], equipment: [], skillProficiencies: [], feat: "skilled", toolProficiencies: [] },
    characterClass: { id: "fighter", equipment: [], features: [], hitDice: 1, primaryAbility: [], proficiencies: { armor: [], skillNumber: 0, skills: [], weapons: [] }, savingThrows: [], subclasses: [] },
    species: { id: "human", name: "Mensch", speed: 9, size: "medium", darkvision: false, languages: [], traits: [] },
    subclass: null,
    size: "medium",
    level: 3,
    xp: 0,
    armorClass: 15,
    currentHitpoints: 20,
    temporaryHitpoints: 0,
    maxHitpoints: 20,
    spentHitDice: 0,
    hitDiceValue: 8,
    successDeathSaves: 0,
    failedDeathSaves: 0,
    proficiencyBonus: 2,
    attributes: {
      strength: { value: 16, modifier: 3, savingThrow: 3, proficiency: false, skills: {} },
      dexterity: { value: 14, modifier: 2, savingThrow: 2, proficiency: false, skills: {} },
      constitution: { value: 14, modifier: 2, savingThrow: 2, proficiency: false, skills: {} },
      intelligence: { value: 10, modifier: 0, savingThrow: 0, proficiency: false, skills: {} },
      wisdom: { value: 12, modifier: 1, savingThrow: 1, proficiency: false, skills: {} },
      charisma: { value: 10, modifier: 0, savingThrow: 0, proficiency: false, skills: {} },
    },
    feats: [],
    heroicInspiration: false,
    armorTraining: { light: false, medium: false, heavy: false, shield: false },
    weaponTraining: { simple: false, martial: false, light: false, finesse: false },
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
    alignment: "lawful_good",
    languages: ["common"],
    equipment: [],
    attunedMagicItems: { "0": "", "1": "", "2": "" },
    coins: { copper: 0, silver: 0, electrum: 0, gold: 0, platinum: 0 },
    notes: "",
    folder: "Eigene",
    ...overrides,
  } as CharacterSheet;
}

function makeCombatant(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: "c1",
    name: "Goblin",
    type: "monster",
    initiative: 0,
    initiativeBonus: 2,
    hp: 7,
    maxHp: 7,
    tempHp: 0,
    armorClass: 15,
    movementRate: 9,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    senses: [],
    turnOrder: 0,
    folder: "Standard",
    ...overrides,
  };
}

function makeEncounter(overrides: Partial<Encounter> = {}): Encounter {
  return {
    id: "e1",
    name: "Goblin Ambush",
    folder: "Eigene",
    combatants: [],
    createdAt: "2024-01-01T00:00:00.000Z",
    updatedAt: "2024-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("serializeToImprovedInitiative", () => {
  beforeEach(() => {
    vi.spyOn(globalThis.crypto, "randomUUID").mockReturnValue(
      "123e4567-e89b-12d3-a456-426614174000",
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should_include_ii_metadata_keys", () => {
    const result = serializeToImprovedInitiative([], [], []);

    expect(result).toHaveProperty("ImprovedInitiative.Spells");
    expect(result).toHaveProperty("ImprovedInitiative.User.SkipIntro");
    expect(result).toHaveProperty("ImprovedInitiative.User.Settings");
    expect(result).toHaveProperty("ImprovedInitiative.User");
    expect(result).toHaveProperty("ImprovedInitiative.AutoSavedEncounters");
    expect(result).toHaveProperty("ImprovedInitiative.PersistentCharacters");
    expect(result).toHaveProperty("ImprovedInitiative.User.AllowTracking");
    expect(result).toHaveProperty("ImprovedInitiative.SavedEncounters");
    expect(result).toHaveProperty("ImprovedInitiative.Creatures");
    expect(result).toHaveProperty("ImprovedInitiative.PlayerCharacters");
  });

  it("should_serialize_character_as_persistent_character", () => {
    const character = makeCharacter({ name: "Aria", folder: "Brudis" });
    const result = serializeToImprovedInitiative([character], [], []);

    const pcKey = Object.keys(result).find((k) => k.startsWith("PersistentCharacters."));
    expect(pcKey).toBeDefined();
    const pc = result[pcKey!] as { Name?: string; Path?: string; StatBlock?: unknown };
    expect(pc).toMatchObject({
      Name: "Aria",
      Path: "Brudis",
    });
    expect(pc.StatBlock).toMatchObject({
      Name: "Aria",
      Path: "Brudis",
      HP: { Value: 20, Notes: "" },
      AC: { Value: 15, Notes: "" },
      InitiativeModifier: 2,
      Abilities: {
        Str: 16,
        Dex: 14,
        Con: 14,
        Int: 10,
        Wis: 12,
        Cha: 10,
      },
      Languages: ["common"],
      Version: "3.17.4",
    });
  });

  it("should_serialize_monster_as_creature", () => {
    const monster = makeCombatant({ name: "Orc", id: "orc-1" });
    const result = serializeToImprovedInitiative([], [monster], []);

    const creatureKey = Object.keys(result).find((k) => k.startsWith("Creatures."));
    expect(creatureKey).toBeDefined();
    const creature = result[creatureKey!];
    expect(creature).toMatchObject({
      Id: "orc-1",
      Name: "Orc",
      HP: { Value: 7, Notes: "" },
      AC: { Value: 15, Notes: "" },
      InitiativeModifier: 2,
      Abilities: {
        Str: 10,
        Dex: 10,
        Con: 10,
        Int: 10,
        Wis: 10,
        Cha: 10,
      },
      Version: "3.17.4",
    });
  });

  it("should_serialize_encounter_as_saved_encounter", () => {
    const encounter = makeEncounter({ name: "Ambush", id: "enc-1" });
    const result = serializeToImprovedInitiative([], [], [encounter]);

    const encKey = Object.keys(result).find((k) => k.startsWith("SavedEncounters."));
    expect(encKey).toBeDefined();
    const enc = result[encKey!];
    expect(enc).toMatchObject({
      Name: "Ambush",
      Path: "Eigene",
      Id: "enc-1",
      Combatants: [],
    });
  });

  it("should_serialize_encounter_combatants_with_stat_blocks", () => {
    const combatant = makeCombatant({ name: "Goblin", id: "gob-1" });
    const encounter = makeEncounter({
      name: "Ambush",
      id: "enc-1",
      combatants: [combatant],
    });
    const result = serializeToImprovedInitiative([], [], [encounter]);

    const encKey = Object.keys(result).find((k) => k.startsWith("SavedEncounters."));
    const enc = result[encKey!] as { Combatants: unknown[] };
    expect(enc.Combatants).toHaveLength(1);
    expect(enc.Combatants[0]).toMatchObject({
      Alias: "Goblin",
      StatBlock: expect.objectContaining({
        Id: "gob-1",
        Name: "Goblin",
      }),
    });
  });

  it("should_generate_unique_ids_for_entities_without_id", () => {
    const character = makeCharacter({ name: "NoId" });
    const monster = makeCombatant({ name: "NoIdMonster", id: "" });
    const encounter = makeEncounter({ name: "NoIdEncounter", id: "" });

    const result = serializeToImprovedInitiative([character], [monster], [encounter]);

    const pcKeys = Object.keys(result).filter((k) => k.startsWith("PersistentCharacters."));
    const creatureKeys = Object.keys(result).filter((k) => k.startsWith("Creatures."));
    const encKeys = Object.keys(result).filter((k) => k.startsWith("SavedEncounters."));

    expect(pcKeys).toHaveLength(1);
    expect(creatureKeys).toHaveLength(1);
    expect(encKeys).toHaveLength(1);
  });

  it("should_handle_empty_inputs", () => {
    const result = serializeToImprovedInitiative([], [], []);

    expect(result["ImprovedInitiative.Creatures"]).toBe("[]");
    expect(result["ImprovedInitiative.PlayerCharacters"]).toBe("[]");
    expect(result["ImprovedInitiative.SavedEncounters"]).toBe("[]");
    expect(result["ImprovedInitiative.PersistentCharacters"]).toBe("[]");
  });

  it("should_store_encounter_ids_in_saved_encounters_array", () => {
    const encounter1 = makeEncounter({ name: "Ambush", id: "enc-1" });
    const encounter2 = makeEncounter({ name: "Forest", id: "enc-2" });
    const result = serializeToImprovedInitiative([], [], [encounter1, encounter2]);

    const savedEncounters = JSON.parse(
      result["ImprovedInitiative.SavedEncounters"] as string,
    );
    expect(savedEncounters).toEqual(["enc-1", "enc-2"]);
  });

  it("should_include_persistent_character_id_for_player_combatants_in_encounter", () => {
    const character = makeCharacter({ name: "Aria", folder: "Brudis" });
    const playerCombatant = makeCombatant({
      name: "Aria",
      id: "aria-1",
      type: "player",
    });
    const encounter = makeEncounter({
      name: "Ambush",
      id: "enc-1",
      combatants: [playerCombatant],
    });
    const result = serializeToImprovedInitiative([character], [], [encounter]);

    const encKey = Object.keys(result).find((k) => k.startsWith("SavedEncounters."));
    const enc = result[encKey!] as { Combatants: unknown[] };
    const pcKey = Object.keys(result).find((k) => k.startsWith("PersistentCharacters."));
    const pcId = pcKey?.replace("PersistentCharacters.", "");
    expect(enc.Combatants[0]).toMatchObject({
      Alias: "Aria",
      PersistentCharacterId: pcId,
      StatBlock: expect.objectContaining({
        Id: "aria-1",
        Name: "Aria",
      }),
    });
  });
});

describe("parseImprovedInitiative", () => {
  const baseStatBlock = {
    Name: "Test",
    HP: { Value: 10 },
    AC: { Value: 12 },
    Abilities: { Str: 10, Dex: 10, Con: 10, Int: 10, Wis: 10, Cha: 10 },
  };

  it("imports creatures as custom monsters with source custom", () => {
    const root = {
      "Creatures.m1": { ...baseStatBlock, Name: "Goblin", Path: "Sumpf" },
    };
    const result = parseImprovedInitiative(root);

    expect(result.monsters).toHaveLength(1);
    expect(result.monsters[0].name).toBe("Goblin");
    expect(result.monsters[0].type).toBe("npc");
    expect(result.monsters[0].source).toBe("custom");
    expect(result.monsters[0].folder).toBe("Sumpf");
    expect(result.players).toHaveLength(0);
    expect(result.encounters).toHaveLength(0);
  });

  it("never assigns the Standard folder to imported monsters", () => {
    const root = {
      "Creatures.m1": { ...baseStatBlock, Name: "A", Path: undefined },
      "Creatures.m2": { ...baseStatBlock, Name: "B", Path: "Standard" },
      "Creatures.m3": { ...baseStatBlock, Name: "C", Path: "Sumpf" },
    };
    const result = parseImprovedInitiative(root);

    expect(result.monsters).toHaveLength(3);
    expect(result.monsters.map((m) => m.folder)).toEqual([
      "Eigene",
      "Eigene",
      "Sumpf",
    ]);
    expect(result.monsters.some((m) => m.folder === "Standard")).toBe(false);
    expect(result.monsters.every((m) => m.source === "custom")).toBe(true);
  });

  it("never assigns the Standard folder to imported encounters", () => {
    const root = {
      "SavedEncounters.e1": {
        Name: "Standard-Encounter",
        Path: "Standard",
        Combatants: [],
      },
      "SavedEncounters.e2": {
        Name: "Ohne-Pfad",
        Path: undefined,
        Combatants: [],
      },
    };
    const result = parseImprovedInitiative(root);

    expect(result.encounters).toHaveLength(2);
    expect(result.encounters[0].folder).toBe("Eigene");
    expect(result.encounters[1].folder).toBeUndefined();
    expect(result.encounters.some((e) => e.folder === "Standard")).toBe(false);
  });

  it("never assigns the Standard folder to imported player characters", () => {
    const root = {
      "PersistentCharacters.p1": {
        Name: "Held",
        Path: "Standard",
        StatBlock: baseStatBlock,
      },
    };
    const result = parseImprovedInitiative(root);

    expect(result.players).toHaveLength(1);
    expect(result.players[0].name).toBe("Held");
    expect(result.players[0].folder).toBe("Eigene");
    expect(result.players.some((p) => p.folder === "Standard")).toBe(false);
  });
});
