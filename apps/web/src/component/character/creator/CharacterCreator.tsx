import React, { useState } from "react";
import { useNavigate } from "react-router";
import { CharacterSheet } from "@repo/domain";
import { Translator } from "@repo/i18n";
import { CharacterCreationStep } from "../../../feature/character/character-creator-steps";
import { stepRegistry } from "../../../feature/character/step-registry";
import { useCharacterEditor } from "../../../feature/character/useCharacterEditor";
import { CharacterService } from "@repo/domain";
import { Button } from "../../ui/Button";
import { CharacterPreview } from "./CharacterPreview";
import { CreatureApi } from "../../../api/creature-api";
import { useCombatStore } from "../../../feature/combat/combatStore";

const STEPS = Object.values(CharacterCreationStep).filter(
  (v): v is CharacterCreationStep => typeof v === "number",
);

async function characterExists(name: string): Promise<boolean> {
  try {
    const characters = await CreatureApi.listCreatures();
    return characters.some((character) => character.name === name);
  } catch {
    // If existence cannot be determined, proceed with saving; a failed
    // save is reported to the user instead of silently blocking it.
    return false;
  }
}

// -----------------------------
// Component
// -----------------------------

export default function CharacterCreator() {
  const translator = new Translator("characterCreator");
  const navigate = useNavigate();
  const saveCharacter = useCombatStore((state) => state.saveCharacter);
  const { character, step, setStep, updateField, save } = useCharacterEditor(
    CharacterService.getEmptyCharacter(),
  );
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const stepIndex = STEPS.indexOf(step);
  const previousStep = stepIndex > 0 ? STEPS[stepIndex - 1] : undefined;
  const nextStep =
    stepIndex >= 0 && stepIndex < STEPS.length - 1
      ? STEPS[stepIndex + 1]
      : undefined;

  async function submitCharacter() {
    setSaving(true);
    setSaveError(null);
    try {
      const exists = await characterExists(character.name);
      if (
        exists &&
        !window.confirm(translator.translate(".overwrite_character"))
      ) {
        return;
      }
      await save();
      // Persistiere auch lokal im combatStore (pro-Session-Speicherung).
      await saveCharacter(character);
      navigate("/character/show");
    } catch (err) {
      setSaveError((err as Error).message || "Fehler beim Speichern");
    } finally {
      setSaving(false);
    }
  }

  function renderCurrentStep() {
    const StepComponent = stepRegistry[step];

    if (!StepComponent) {
      return <div>Tab nicht gefunden</div>;
    }
    return (
      <StepComponent
        character={character}
        updateField={(field: string, value: any) =>
          updateField(field as keyof CharacterSheet, value)
        }
      />
    );
  }

  return (
    <div style={styles.layout}>
      {/* NAV */}
      <aside style={styles.card}>
        <h2>{translator.translate(".title")}</h2>
        {STEPS.map((s, i) => (
            <div
              key={i}
              onClick={() => setStep(s)}
              style={{
                ...styles.step,
                borderColor: step === s ? "#3b82f6" : "#4b4f57",
              }}
            >
              {translator.translate(
                `.steps.${CharacterCreationStep[s].toLowerCase()}.title`,
              )}
            </div>
          ))}
        <Button
          variant="primary"
          onClick={() => void submitCharacter()}
          disabled={saving}
        >
          {saving ? "Speichere…" : translator.translate(".submit")}
        </Button>
        {saveError && (
          <p role="alert" style={{ color: "#f87171" }}>
            {saveError}
          </p>
        )}
      </aside>

      {/* MAIN */}
      <main style={styles.card}>
        {renderCurrentStep()}
        <div
          style={{
            position: "sticky",
            bottom: 0,
            backgroundColor: "#2b2d31",
            zIndex: 10,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginTop: 16,
            paddingTop: 12,
            paddingBottom: 4,
            borderTop: "1px solid #4b4f57",
          }}
        >
          <Button
            type="button"
            variant="secondary"
            disabled={previousStep === undefined}
            onClick={() => previousStep !== undefined && setStep(previousStep)}
          >
            Zurück
          </Button>
          <div style={{ display: "flex", gap: 8 }}>
            <Button
              type="button"
              variant="secondary"
              onClick={() => navigate("/character/show")}
            >
              Abbrechen
            </Button>
            <Button
              type="button"
              variant="primary"
              disabled={nextStep === undefined}
              onClick={() => nextStep !== undefined && setStep(nextStep)}
            >
              Weiter
            </Button>
          </div>
        </div>
      </main>

      {/* PREVIEW */}
      <CharacterPreview character={character} />
    </div>
  );
}

// -----------------------------
// Styles (keeps your dark UI system)
// -----------------------------

const styles: Record<string, React.CSSProperties> = {
  layout: {
    display: "grid",
    gridTemplateColumns: "260px 1fr 320px",
    gap: 16,
    padding: 20,
    minHeight: "100vh",
    background: "#1e1f22",
    color: "#f5f5f5",
    fontFamily: "Arial",
  },
  card: {
    background: "#2b2d31",
    border: "1px solid #4b4f57",
    borderRadius: 14,
    padding: 16,
  },
  step: {
    padding: 10,
    borderRadius: 10,
    border: "1px solid #4b4f57",
    marginBottom: 8,
    cursor: "pointer",
  },
  choice: {
    padding: 10,
    border: "1px solid #4b4f57",
    borderRadius: 10,
    marginBottom: 8,
    cursor: "pointer",
  },
  input: {
    width: "100%",
    padding: 10,
    marginBottom: 10,
    borderRadius: 10,
    border: "1px solid #4b4f57",
    background: "#33363c",
    color: "#f5f5f5",
  },
  textarea: {
    width: "100%",
    minHeight: 120,
    padding: 10,
    borderRadius: 10,
    border: "1px solid #4b4f57",
    background: "#33363c",
    color: "#f5f5f5",
  },
};
