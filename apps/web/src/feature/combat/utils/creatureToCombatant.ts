import type { CharacterSheet, Combatant, Skill } from "@repo/domain";

export function characterSheetToCombatant(
  sheet: CharacterSheet,
  isPlayer = false,
): Omit<Combatant, "turnOrder"> {
  const skills: Skill[] = [];
  for (const attribute of Object.keys(
    sheet.attributes,
  ) as (keyof typeof sheet.attributes)[]) {
    const attr = sheet.attributes[attribute];
    const skillMap = attr.skills as Record<string, { modifier?: number }>;
    for (const skillName of Object.keys(skillMap)) {
      const skillData = skillMap[skillName];
      if (skillData.modifier == null) continue;
      skills.push({
        name: skillName,
        bonus: skillData.modifier,
      });
    }
  }

  return {
    id: crypto?.randomUUID?.() ?? `c-${Date.now()}`,
    name: sheet.name,
    type: isPlayer ? "player" : "npc",
    initiative: sheet.initiative,
    initiativeBonus: 0,
    hp: sheet.currentHitpoints,
    maxHp: sheet.maxHitpoints,
    tempHp: sheet.temporaryHitpoints,
    armorClass: sheet.armorClass,
    movementRate: sheet.species.speed,
    passivePerception: sheet.passivePerception,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    source: "custom",
    description: sheet.story || sheet.appearance || undefined,
    imageUrl: sheet.imageUrl,
    strength: sheet.attributes.strength.value,
    dexterity: sheet.attributes.dexterity.value,
    constitution: sheet.attributes.constitution.value,
    intelligence: sheet.attributes.intelligence.value,
    wisdom: sheet.attributes.wisdom.value,
    charisma: sheet.attributes.charisma.value,
    savingThrowStrength: sheet.attributes.strength.savingThrow,
    savingThrowDexterity: sheet.attributes.dexterity.savingThrow,
    savingThrowConstitution: sheet.attributes.constitution.savingThrow,
    savingThrowIntelligence: sheet.attributes.intelligence.savingThrow,
    savingThrowWisdom: sheet.attributes.wisdom.savingThrow,
    savingThrowCharisma: sheet.attributes.charisma.savingThrow,
    skills,
    senses: [],
    languages: sheet.languages,
    actions: sheet.attacks.map((attack) => ({
      name: attack.name,
      description: attack.notes
        ? `${attack.damage} · ${attack.notes}`
        : attack.damage,
      damageType: attack.damageType,
    })),
    bonusActions: [],
    legendaryActions: [],
    mythicActions: [],
  };
}

/**
 * Felder, die den Kampf-Runtimestatus darstellen und beim Synchronisieren eines
 * Charakters NICHT überschrieben werden dürfen (sonst gingen aktuelle TP,
 * Initiative, Bedingungen usw. verloren).
 */
export const RUNTIME_COMBATANT_FIELDS = [
  "id",
  "turnOrder",
  "hp",
  "tempHp",
  "conditions",
  "isDead",
  "isConcentrating",
  "concentrationSpell",
  "initiative",
  "initiativeBonus",
  "initiativeModifier",
  "initiativeRoll",
  "hidden",
  "owner",
  "notes",
] as const;

/**
 * Leitet aus einem Kreaturen-Bogen (Monster/Charakter) nur die statischen,
 * aus dem Bogen stammenden Felder ab, ohne den Kampf-Runtimestatus zu
 * überschreiben (TP, Bedingungen, Initiative etc.).
 */
export function combatantPatchFromSource(
  source: Omit<Combatant, "turnOrder">,
): Partial<Omit<Combatant, "id">> {
  const patch: Record<string, unknown> = { ...source };
  for (const key of RUNTIME_COMBATANT_FIELDS) {
    delete patch[key];
  }
  return patch as Partial<Omit<Combatant, "id">>;
}

/**
 * Leitet aus einem Charakterbogen nur die statischen, aus dem Bogen stammenden
 * Felder ab (ohne Runtimestatus), um einen bereits im Kampf befindlichen
 * Kämpfer zu aktualisieren, ohne den Kampfzustand zu verlieren.
 */
export function characterSheetToCombatantPatch(
  sheet: CharacterSheet,
): Partial<Omit<Combatant, "id">> {
  const full = characterSheetToCombatant(sheet, true);
  const patch: Record<string, unknown> = { ...full };
  for (const key of RUNTIME_COMBATANT_FIELDS) {
    delete patch[key];
  }
  return patch as Partial<Omit<Combatant, "id">>;
}
