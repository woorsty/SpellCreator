import React from "react";
import type { Combatant } from "@repo/domain";
import { useCombatStore } from "../combatStore";
import {
  characterSheetToCombatantPatch,
  combatantPatchFromSource,
} from "../utils/creatureToCombatant";
import { CharacterEditDialog } from "./CharacterEditDialog";
import { MonsterEditModal } from "./MonsterEditModal";

type CombatantEditDialogProps = {
  combatant: Combatant;
  onClose: () => void;
};

function withMaxHpClamp(
  combatant: Combatant,
  patch: Partial<Omit<Combatant, "id">>,
): Partial<Omit<Combatant, "id">> {
  if (typeof patch.maxHp === "number" && combatant.hp > patch.maxHp) {
    return { ...patch, hp: patch.maxHp };
  }
  return patch;
}

export function CombatantEditDialog({
  combatant,
  onClose,
}: CombatantEditDialogProps) {
  const {
    creatures,
    monsters,
    updateCombatant,
    updateMonster,
    saveMonster,
    fetchCreatures,
  } = useCombatStore();

  const isPlayer = combatant.type === "player";
  const character = isPlayer
    ? creatures.find((c) => c.name === combatant.name)
    : undefined;
  const monster = !isPlayer
    ? monsters.find((m) => m.name === combatant.name)
    : undefined;

  if (isPlayer) {
    if (!character) {
      return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="fixed inset-0 bg-black/60" onClick={onClose} />
          <div className="relative bg-surface p-6 rounded-2xl shadow-dnd max-w-md">
            <h2 className="text-lg font-serif font-bold text-text mb-2">
              Charakter bearbeiten
            </h2>
            <p className="text-sm text-text-muted mb-4">
              Der Charakter "{combatant.name}" wurde nicht gefunden. Bitte lade
              die Charaktere neu oder benenne den Kämpfer um.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-primary text-white text-sm"
            >
              Schließen
            </button>
          </div>
        </div>
      );
    }

    return (
      <CharacterEditDialog
        character={character}
        onClose={onClose}
        onSaved={async (updated) => {
          await fetchCreatures();
          await updateCombatant(
            combatant.id,
            withMaxHpClamp(combatant, characterSheetToCombatantPatch(updated)),
          );
        }}
      />
    );
  }

  // Für Monster/NPCs bearbeiten wir den gespeicherten Kreaturen-Bogen.
  // Gibt es keinen (z. B. ad-hoc im Kampf erzeugte Kreatur), editieren wir
  // den Kämpfer selbst und speichern ihn anschließend als eigenes Monster.
  const editSource = monster ?? { ...combatant, source: "custom" };

  return (
    <MonsterEditModal
      monster={editSource}
      onClose={onClose}
      onAdd={() => {}}
      onSave={async (updated) => {
        if (monster) {
          await updateMonster(monster.name, updated);
        } else {
          await saveMonster(updated);
        }
        await updateCombatant(
          combatant.id,
          withMaxHpClamp(combatant, combatantPatchFromSource(updated)),
        );
      }}
    />
  );
}