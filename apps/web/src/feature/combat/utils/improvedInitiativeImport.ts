import {
  CharacterService,
  DamageType,
  type ActionEntry,
  type CharacterSheet,
  type Combatant,
  type Encounter,
} from "@repo/domain";

const DEFAULT_FOLDER = "Eigene";
const STANDARD_FOLDER = "Standard";
const DEFAULT_SPEED = 9;

type IiEntry = { Name?: string; Content?: string; Usage?: string };

type IiStatBlock = {
  Id?: string;
  Name?: string;
  Path?: string;
  Source?: string;
  Type?: string;
  HP?: { Value?: number; Notes?: string };
  AC?: { Value?: number; Notes?: string };
  InitiativeModifier?: number;
  InitiativeAdvantage?: boolean;
  Speed?: string[];
  Abilities?: {
    Str?: number;
    Dex?: number;
    Con?: number;
    Int?: number;
    Wis?: number;
    Cha?: number;
  };
  DamageVulnerabilities?: string[];
  DamageResistances?: string[];
  DamageImmunities?: string[];
  ConditionImmunities?: string[];
  Saves?: { Name: string; Modifier: number }[];
  Skills?: { Name: string; Modifier: number }[];
  Senses?: string[];
  Languages?: string[];
  Challenge?: string;
  Traits?: IiEntry[];
  Actions?: IiEntry[];
  BonusActions?: IiEntry[];
  Reactions?: IiEntry[];
  LegendaryActions?: IiEntry[];
  MythicActions?: IiEntry[];
  Conditions?: IiEntry[];
  Description?: string;
  Player?: string;
  ImageURL?: string;
  Version?: string;
  CustomFields?: unknown[];
  LastUpdateMs?: number;
};

type IiCreature = IiStatBlock;

type IiPersistentCharacter = {
  Name?: string;
  Path?: string;
  StatBlock?: IiStatBlock;
};

type IiEncounterCombatant = {
  Alias?: string;
  StatBlock?: IiStatBlock;
};

type IiEncounter = {
  Name?: string;
  Path?: string;
  Id?: string;
  Combatants?: IiEncounterCombatant[];
};

export type ImprovedInitiativeImport = {
  monsters: Omit<Combatant, "turnOrder">[];
  players: CharacterSheet[];
  encounters: Encounter[];
};

function uid(): string {
  return (
    globalThis.crypto?.randomUUID?.() ?? `ii-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}

/**
 * Strips characters that are invalid in file names across platforms so the
 * imported entities can be persisted server-side (which uses the name as the
 * file name).
 */
function sanitizeName(name: string): string {
  return name.replace(/[<>:"/\\|?*]/g, "-").trim() || "Unbenannt";
}

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

function parseSpeed(speed: string[] | undefined): number {
  if (!Array.isArray(speed)) return DEFAULT_SPEED;
  for (const entry of speed) {
    const match = String(entry).match(/\d+/);
    if (match) return Number(match[0]);
  }
  return DEFAULT_SPEED;
}

function resolveFolder(path: string | undefined): string | undefined {
  if (!path) return undefined;
  if (path === STANDARD_FOLDER) return DEFAULT_FOLDER;
  return path;
}

function mapEntries(entries: IiEntry[] | undefined) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((e) => e && (e.Name || e.Content))
    .map((e) => ({
      name: e.Name ?? "",
      description: e.Content ?? "",
    }));
}

function mapSkills(skills: unknown[] | undefined) {
  if (!Array.isArray(skills)) return [];
  const result: { name: string; bonus: number }[] = [];
  for (const raw of skills) {
    if (typeof raw === "string") {
      result.push({ name: raw, bonus: 0 });
      continue;
    }
    if (raw && typeof raw === "object") {
      const obj = raw as Record<string, unknown>;
      const name = (obj.Name ?? obj.name ?? "") as string;
      const bonus = toNumber(obj.Bonus ?? obj.bonus ?? 0);
      if (name) result.push({ name, bonus });
    }
  }
  return result;
}

function statBlockToCombatant(
  sb: IiStatBlock,
  options: { type: Combatant["type"]; folder?: string; name?: string; source?: Combatant["source"] },
): Omit<Combatant, "turnOrder"> {
  const abilities = sb.Abilities ?? {};
  const strength = toNumber(abilities.Str, 10);
  const dexterity = toNumber(abilities.Dex, 10);
  const constitution = toNumber(abilities.Con, 10);
  const intelligence = toNumber(abilities.Int, 10);
  const wisdom = toNumber(abilities.Wis, 10);
  const charisma = toNumber(abilities.Cha, 10);
  const hp = toNumber(sb.HP?.Value, 0);

  return {
    id: uid(),
    name: options.name ?? sb.Name ?? "",
    type: options.type,
    initiative: 0,
    initiativeBonus: toNumber(sb.InitiativeModifier, 0),
    hp,
    maxHp: hp,
    tempHp: 0,
    armorClass: toNumber(sb.AC?.Value, 10),
    movementRate: parseSpeed(sb.Speed),
    conditions: [],
    isDead: false,
    isConcentrating: false,
    source: options.source ?? "custom",
    folder: options.folder,
    description: sb.Description || undefined,
    imageUrl: sb.ImageURL || undefined,
    strength,
    dexterity,
    constitution,
    intelligence,
    wisdom,
    charisma,
    savingThrowStrength: abilityModifier(strength),
    savingThrowDexterity: abilityModifier(dexterity),
    savingThrowConstitution: abilityModifier(constitution),
    savingThrowIntelligence: abilityModifier(intelligence),
    savingThrowWisdom: abilityModifier(wisdom),
    savingThrowCharisma: abilityModifier(charisma),
    skills: mapSkills(sb.Skills),
    senses: Array.isArray(sb.Senses) ? sb.Senses : [],
    damageVulnerabilities: Array.isArray(sb.DamageVulnerabilities)
      ? sb.DamageVulnerabilities
      : [],
    damageResistances: Array.isArray(sb.DamageResistances)
      ? sb.DamageResistances
      : [],
    damageImmunities: Array.isArray(sb.DamageImmunities)
      ? sb.DamageImmunities
      : [],
    conditionImmunities: Array.isArray(sb.ConditionImmunities)
      ? sb.ConditionImmunities
      : [],
    languages: Array.isArray(sb.Languages) ? sb.Languages : [],
    challengeRating: sb.Challenge || undefined,
    traits: mapEntries(sb.Traits),
    actions: mapEntries(sb.Actions),
    bonusActions: mapEntries(sb.BonusActions),
    legendaryActions: mapEntries(sb.LegendaryActions),
    mythicActions: mapEntries(sb.MythicActions),
  };
}

function statBlockToCharacterSheet(
  sb: IiStatBlock,
  folder: string | undefined,
  name?: string,
): CharacterSheet {
  const sheet = CharacterService.getEmptyCharacter();
  const abilities = sb.Abilities ?? {};
  const values: Record<keyof CharacterSheet["attributes"], number> = {
    strength: toNumber(abilities.Str, 10),
    dexterity: toNumber(abilities.Dex, 10),
    constitution: toNumber(abilities.Con, 10),
    intelligence: toNumber(abilities.Int, 10),
    wisdom: toNumber(abilities.Wis, 10),
    charisma: toNumber(abilities.Cha, 10),
  };

  for (const key of Object.keys(values) as (keyof typeof values)[]) {
    const value = values[key];
    const modifier = abilityModifier(value);
    sheet.attributes[key].value = value;
    sheet.attributes[key].modifier = modifier;
    sheet.attributes[key].savingThrow = modifier;
  }

  const hp = toNumber(sb.HP?.Value, 0);
  sheet.name = name ?? sb.Name ?? "";
  sheet.folder = folder;
  sheet.armorClass = toNumber(sb.AC?.Value, 10);
  sheet.maxHitpoints = hp;
  sheet.currentHitpoints = hp;
  sheet.temporaryHitpoints = 0;
  sheet.initiative = toNumber(sb.InitiativeModifier, abilityModifier(values.dexterity));
  sheet.languages = Array.isArray(sb.Languages) ? sb.Languages : [];
  sheet.attacks = (Array.isArray(sb.Actions) ? sb.Actions : []).map((a) => ({
    id: uid(),
    name: a.Name ?? "",
    attackBonus: 0,
    sg: 0,
    damage: a.Content ?? "",
    damageType: DamageType.BLUDGEONING,
    notes: "",
  }));

  return sheet;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * Parses an Improved Initiative export (improved-initiative.json) into the
 * internal monster, player-character and encounter representations.
 */
export function parseImprovedInitiative(
  root: unknown,
): ImprovedInitiativeImport {
  const result: ImprovedInitiativeImport = {
    monsters: [],
    players: [],
    encounters: [],
  };
  if (!isRecord(root)) return result;

  for (const [key, value] of Object.entries(root)) {
    if (key.startsWith("Creatures.") && isRecord(value)) {
      const sb = value as IiStatBlock;
      result.monsters.push(
        statBlockToCombatant(sb, {
          type: "npc",
          folder: resolveFolder(sb.Path) ?? DEFAULT_FOLDER,
          name: sanitizeName(sb.Name ?? ""),
          source: "custom",
        }),
      );
    } else if (
      key.startsWith("PersistentCharacters.") &&
      isRecord(value)
    ) {
      const pc = value as IiPersistentCharacter;
      const sb = pc.StatBlock;
      if (!sb) continue;
      result.players.push(
        statBlockToCharacterSheet(
          sb,
          resolveFolder(pc.Path || sb.Path),
          sanitizeName(pc.Name ?? sb.Name ?? ""),
        ),
      );
    } else if (key.startsWith("SavedEncounters.") && isRecord(value)) {
      const enc = value as IiEncounter;
      const combatants = (Array.isArray(enc.Combatants) ? enc.Combatants : [])
        .filter((c) => !!c?.StatBlock)
        .map((c) =>
          statBlockToCombatant(c.StatBlock as IiStatBlock, {
            type: "npc",
            name: c.Alias || c.StatBlock?.Name,
            source: "imported",
          }),
        );
      const now = new Date().toISOString();
      result.encounters.push({
        id: enc.Id || uid(),
        name: enc.Name || "",
        folder: resolveFolder(enc.Path),
        combatants,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return result;
}

/**
 * Serializes internal CharacterSheet, Combatant and Encounter representations
 * into the Improved Initiative JSON format so they can be re-imported by
 * `parseImprovedInitiative` or by the original Improved Initiative tool.
 */
export function serializeToImprovedInitiative(
  characters: CharacterSheet[],
  monsters: Combatant[],
  encounters: Encounter[],
): Record<string, unknown> {
  const root: Record<string, unknown> = {
    "ImprovedInitiative.Spells": "[]",
    "ImprovedInitiative.User.SkipIntro": "true",
    "ImprovedInitiative.User.Settings": "[]",
    "ImprovedInitiative.User": '["Settings","SkipIntro","AllowTracking"]',
    "ImprovedInitiative.AutoSavedEncounters": '["default"]',
    "ImprovedInitiative.PersistentCharacters": "[]",
    "ImprovedInitiative.User.AllowTracking": "true",
    "ImprovedInitiative.SavedEncounters": "[]",
    "ImprovedInitiative.Creatures": "[]",
    "_gcl_ls": "{}",
    "ImprovedInitiative.PlayerCharacters": "[]",
  };

  const now = Date.now();
  const encounterIds: string[] = [];
  const creatureIds: string[] = [];
  const characterIdMap = new Map<string, string>();

  for (const character of characters) {
    const id = `pc-${crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    characterIdMap.set(character.name, id);
    const statBlock = characterSheetToIiStatBlock(character, now);
    root[`PersistentCharacters.${id}`] = {
      Id: id,
      Version: "3.17.4",
      Name: character.name,
      Path: character.folder,
      LastUpdateMs: now,
      CurrentHP: character.currentHitpoints,
      StatBlock: statBlock,
      Notes: "",
    };
  }

  for (const monster of monsters) {
    const id =
      monster.id ||
      `mc-${crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    creatureIds.push(id);
    root[`Creatures.${id}`] = combatantToIiStatBlock(monster, now);
  }

  for (const encounter of encounters) {
    const id =
      encounter.id ||
      `enc-${crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)}`;
    encounterIds.push(id);
    root[`SavedEncounters.${id}`] = {
      Name: encounter.name,
      Path: encounter.folder,
      Id: id,
      Combatants: (encounter.combatants ?? []).map((c, index) => {
        const statBlock = combatantToIiStatBlock(c, now);
        const combatantEntry: Record<string, unknown> = {
          Id: c.id,
          StatBlock: statBlock,
          CurrentHP: c.hp,
          CurrentNotes: "",
          TemporaryHP: c.tempHp ?? 0,
          Initiative: c.initiative,
          InitiativeGroup: null,
          Alias: c.name,
          IndexLabel: index + 1,
          Tags: (c.conditions ?? []).map((cond) => ({
            Text: cond.name,
            Hidden: false,
            DurationRemaining: cond.rounds ?? -1,
            DurationTiming: "StartOfTurn",
            DurationCombatantId: "",
          })),
          Hidden: c.hidden ?? false,
          RevealedAC: false,
          Color: "",
          ReactionsSpent: 0,
          RoundCounter: 0,
          InterfaceVersion: "3.17.4",
          ElapsedSeconds: 0,
        };
        if (c.type === "player") {
          const pcId = characterIdMap.get(c.name);
          if (pcId) {
            combatantEntry.PersistentCharacterId = pcId;
          }
        }
        return combatantEntry;
      }),
      BackgroundImageUrl: null,
      Version: "3.17.4",
      LastUpdateMs: now,
    };
  }

  root["ImprovedInitiative.SavedEncounters"] = JSON.stringify(encounterIds);
  root["ImprovedInitiative.Creatures"] = JSON.stringify(creatureIds);

  return root;
}

function characterSheetToIiStatBlock(
  character: CharacterSheet,
  lastUpdateMs: number,
): IiStatBlock {
  const abilities = character.attributes;
  const saves = [
    { Name: "Strength", Modifier: character.attributes.strength.savingThrow ?? 0 },
    { Name: "Dexterity", Modifier: character.attributes.dexterity.savingThrow ?? 0 },
    { Name: "Constitution", Modifier: character.attributes.constitution.savingThrow ?? 0 },
    { Name: "Intelligence", Modifier: character.attributes.intelligence.savingThrow ?? 0 },
    { Name: "Wisdom", Modifier: character.attributes.wisdom.savingThrow ?? 0 },
    { Name: "Charisma", Modifier: character.attributes.charisma.savingThrow ?? 0 },
  ];
  const skills: { Name: string; Modifier: number }[] = [];
  for (const [attrName, attr] of Object.entries(abilities)) {
    for (const [skillName, skill] of Object.entries(attr.skills)) {
      const modifier = CharacterService.getSkillModifier(character, attrName as any, skillName as any);
      if (modifier !== 0 || skill.proficiency || skill.expertise) {
        skills.push({ Name: skillName, Modifier: modifier });
      }
    }
  }

  return {
    Id: `pc-${character.name}`,
    Name: character.name,
    Path: character.folder,
    Source: "",
    Type: "",
    HP: {
      Value: character.maxHitpoints,
      Notes: "",
    },
    AC: {
      Value: character.armorClass,
      Notes: "",
    },
    InitiativeModifier: character.initiative,
    InitiativeAdvantage: false,
    Speed: [],
    Abilities: {
      Str: abilities.strength.value,
      Dex: abilities.dexterity.value,
      Con: abilities.constitution.value,
      Int: abilities.intelligence.value,
      Wis: abilities.wisdom.value,
      Cha: abilities.charisma.value,
    },
    DamageVulnerabilities: [],
    DamageResistances: [],
    DamageImmunities: [],
    ConditionImmunities: [],
    Saves: saves,
    Skills: skills,
    Senses: [`Passive Wahrnehmung ${character.passivePerception}`],
    Languages: character.languages ?? [],
    Challenge: "",
    Traits: character.feats.map((f) => ({
      Name: f.name,
      Content: f.text,
      Usage: "",
    })),
    Actions: character.attacks.map((a) => ({
      Name: a.name,
      Content: a.damage,
      Usage: "",
    })),
    BonusActions: [],
    Reactions: [],
    LegendaryActions: [],
    MythicActions: [],
    Conditions: [],
    Description: character.story || character.notes,
    Player: "player",
    ImageURL: "",
    Version: "3.17.4",
    CustomFields: [],
    LastUpdateMs: lastUpdateMs,
  };
}

function combatantToIiStatBlock(
  combatant: Omit<Combatant, "turnOrder">,
  lastUpdateMs: number,
): IiStatBlock {
  const saves = [
    { Name: "Strength", Modifier: combatant.savingThrowStrength ?? 0 },
    { Name: "Dexterity", Modifier: combatant.savingThrowDexterity ?? 0 },
    { Name: "Constitution", Modifier: combatant.savingThrowConstitution ?? 0 },
    { Name: "Intelligence", Modifier: combatant.savingThrowIntelligence ?? 0 },
    { Name: "Wisdom", Modifier: combatant.savingThrowWisdom ?? 0 },
    { Name: "Charisma", Modifier: combatant.savingThrowCharisma ?? 0 },
  ];
  const skills = (combatant.skills ?? []).map((s) => ({
    Name: s.name,
    Modifier: s.bonus,
  }));

  return {
    Id: combatant.id,
    Name: combatant.name,
    Path: combatant.folder,
    Source: "",
    Type: "",
    HP: {
      Value: combatant.maxHp,
      Notes: "",
    },
    AC: {
      Value: combatant.armorClass,
      Notes: "",
    },
    InitiativeModifier: combatant.initiativeBonus,
    InitiativeAdvantage: false,
    Speed: combatant.movementRate ? [`${combatant.movementRate}m`] : [],
    Abilities: {
      Str: combatant.strength ?? 10,
      Dex: combatant.dexterity ?? 10,
      Con: combatant.constitution ?? 10,
      Int: combatant.intelligence ?? 10,
      Wis: combatant.wisdom ?? 10,
      Cha: combatant.charisma ?? 10,
    },
    DamageVulnerabilities: combatant.damageVulnerabilities ?? [],
    DamageResistances: combatant.damageResistances ?? [],
    DamageImmunities: combatant.damageImmunities ?? [],
    ConditionImmunities: combatant.conditionImmunities ?? [],
    Saves: saves,
    Skills: skills,
    Senses: combatant.senses ?? [],
    Languages: combatant.languages ?? [],
    Challenge: combatant.challengeRating ?? "",
    Traits: (combatant.traits ?? []).map((t) => ({
      Name: t.name,
      Content: t.description,
      Usage: "",
    })),
    Actions: (combatant.actions ?? []).map((a) => ({
      Name: a.name,
      Content: a.description,
      Usage: "",
    })),
    BonusActions: (combatant.bonusActions ?? []).map((a: ActionEntry) => ({
      Name: a.name,
      Content: a.description,
      Usage: "",
    })),
    Reactions: [],
    LegendaryActions: (combatant.legendaryActions ?? []).map((a: ActionEntry) => ({
      Name: a.name,
      Content: a.description,
      Usage: "",
    })),
    MythicActions: (combatant.mythicActions ?? []).map((a: ActionEntry) => ({
      Name: a.name,
      Content: a.description,
      Usage: "",
    })),
    Conditions: (combatant.conditions ?? []).map((c) => ({
      Name: c.name,
      Content: c.description ?? "",
      Usage: "",
    })),
    Description: combatant.description || "",
    Player: combatant.type === "player" ? "player" : "",
    ImageURL: combatant.imageUrl || "",
    Version: "3.17.4",
    CustomFields: [],
    LastUpdateMs: lastUpdateMs,
  };
}