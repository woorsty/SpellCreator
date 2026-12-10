import { useCallback, useReducer } from "react";
import type { CharacterSheet } from "@repo/domain";
import { CharacterService } from "@repo/domain";
import { CharacterCreationStep } from "./character-creator-steps";
import { characterCreationReducer } from "./characterCreator.reducer";
import type { State } from "./characterCreator.types";
import { API_BASE } from "../../api/base";

export type CharacterEditor = {
  character: CharacterSheet;
  step: CharacterCreationStep;
  setStep: (step: CharacterCreationStep) => void;
  updateField: (field: string, value: unknown) => void;
  save: () => Promise<CharacterSheet>;
};

/**
 * Shared state container for editing a character sheet.
 *
 * Both the full-page creator and the in-combat edit dialog use this hook so the
 * editing logic (reducer wiring, parameter calculation and persistence) lives in
 * exactly one place.
 */
export function useCharacterEditor(
  initialCharacter: CharacterSheet,
): CharacterEditor {
  const [state, dispatch] = useReducer(characterCreationReducer, {
    step: CharacterCreationStep.BASIC_INFO,
    character: initialCharacter,
  } as State);

  const setStep = useCallback(
    (step: CharacterCreationStep) => dispatch({ type: "SET_STEP", step }),
    [],
  );

  const updateField = useCallback((field: string, value: unknown) => {
    dispatch({
      type: "UPDATE_FIELD",
      field: field as keyof CharacterSheet,
      value: value as CharacterSheet[keyof CharacterSheet],
    });
  }, []);

  const save = useCallback(async () => {
    CharacterService.calculateParameters(state.character);
    await CharacterService.saveCharacter(state.character, API_BASE);
    return state.character;
  }, [state.character]);

  return {
    character: state.character,
    step: state.step,
    setStep,
    updateField,
    save,
  };
}