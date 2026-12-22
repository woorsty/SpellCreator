import React from "react";
import type { Combatant } from "@repo/domain";
import { AddCombatantForm } from "./AddCombatantForm";

type MonsterEditModalProps = {
  monster?: Combatant;
  onClose: () => void;
  onAdd: (combatant: Omit<Combatant, "turnOrder">) => void | Promise<void>;
  onSave: (monster: Omit<Combatant, "turnOrder">) => void | Promise<void>;
};

/**
 * Zentrales Modal zum Anlegen und Bearbeiten von Monstern/NPCs.
 * Wird sowohl von MonsterManager (Kreaturen-Tab) als auch von
 * CombatantEditDialog (Initiativeliste, Stift-Button) wiederverwendet.
 */
export function MonsterEditModal({
  monster,
  onClose,
  onAdd,
  onSave,
}: MonsterEditModalProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-surface p-4 rounded max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <AddCombatantForm
          open
          monster={monster}
          onClose={onClose}
          onAdd={onAdd}
          onSave={onSave}
        />
      </div>
    </div>
  );
}