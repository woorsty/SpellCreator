import React, { useState } from "react";
import type { CharacterSheet } from "@repo/domain";
import { Translator } from "@repo/i18n";
import { Dialog } from "../../../component/ui/Dialog";
import { Button } from "../../../component/ui/Button";
import { CharacterCreationStep } from "../../../feature/character/character-creator-steps";
import { stepRegistry } from "../../../feature/character/step-registry";
import { useCharacterEditor } from "../../../feature/character/useCharacterEditor";

type CharacterEditDialogProps = {
  character: CharacterSheet;
  onClose: () => void;
  onSaved?: (character: CharacterSheet) => void | Promise<void>;
};

const STEPS = Object.values(CharacterCreationStep).filter(
  (value): value is CharacterCreationStep => typeof value === "number",
);

export function CharacterEditDialog({
  character,
  onClose,
  onSaved,
}: CharacterEditDialogProps) {
  const translator = new Translator("characterCreator");
  const { character: draft, step, setStep, updateField, save } =
    useCharacterEditor(character);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const StepComponent = stepRegistry[step];

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const saved = await save();
      await onSaved?.(saved);
      onClose();
    } catch (err) {
      setError((err as Error).message || "Speichern fehlgeschlagen");
      setSaving(false);
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={`${draft.name || "Charakter"} bearbeiten`}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1 border-b border-border pb-2">
          {STEPS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(s)}
              className={`px-2 py-1 rounded text-xs transition-colors ${
                step === s
                  ? "bg-primary text-white"
                  : "bg-surface-2 text-text-muted hover:text-text"
              }`}
            >
              {translator.translate(
                `.steps.${CharacterCreationStep[s].toLowerCase()}.title`,
              )}
            </button>
          ))}
        </div>

        <div className="max-h-[55vh] overflow-y-auto pr-1">
          <StepComponent character={draft} updateField={updateField} />
        </div>

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button
            type="button"
            variant="primary"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? "Speichere…" : "Speichern"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}