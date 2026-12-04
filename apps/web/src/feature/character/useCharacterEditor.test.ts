import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { CharacterSheet } from "@repo/domain";

const saveCharacter = vi.fn();
const calculateParameters = vi.fn();

vi.mock("@repo/domain", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@repo/domain")>();
  return {
    ...actual,
    CharacterService: {
      getEmptyCharacter: actual.CharacterService.getEmptyCharacter,
      calculateParameters: (...args: unknown[]) => calculateParameters(...args),
      saveCharacter: (...args: unknown[]) => saveCharacter(...args),
    },
  };
});

import { CharacterService } from "@repo/domain";
import { useCharacterEditor } from "./useCharacterEditor";
import { CharacterCreationStep } from "./character-creator-steps";

function makeCharacter(): CharacterSheet {
  return CharacterService.getEmptyCharacter();
}

describe("useCharacterEditor", () => {
  beforeEach(() => {
    saveCharacter.mockReset();
    calculateParameters.mockReset();
    saveCharacter.mockResolvedValue(undefined);
  });

  it("should_update_top_level_field_when_updateField_called", () => {
    const { result } = renderHook(() => useCharacterEditor(makeCharacter()));

    act(() => result.current.updateField("name", "Aragorn"));

    expect(result.current.character.name).toBe("Aragorn");
  });

  it("should_update_nested_field_when_updateField_called_with_path", () => {
    const { result } = renderHook(() => useCharacterEditor(makeCharacter()));

    act(() => result.current.updateField("attributes.strength.value", 18));

    expect(result.current.character.attributes.strength.value).toBe(18);
  });

  it("should_change_step_when_setStep_called", () => {
    const { result } = renderHook(() => useCharacterEditor(makeCharacter()));

    act(() => result.current.setStep(CharacterCreationStep.ATTRIBUTES));

    expect(result.current.step).toBe(CharacterCreationStep.ATTRIBUTES);
  });

  it("should_calculate_parameters_and_save_when_save_called", async () => {
    const { result } = renderHook(() => useCharacterEditor(makeCharacter()));

    act(() => result.current.updateField("name", "Aragorn"));
    await act(async () => {
      await result.current.save();
    });

    expect(calculateParameters).toHaveBeenCalledTimes(1);
    expect(saveCharacter).toHaveBeenCalledTimes(1);
    const saved = saveCharacter.mock.calls[0][0] as CharacterSheet;
    expect(saved.name).toBe("Aragorn");
  });
});