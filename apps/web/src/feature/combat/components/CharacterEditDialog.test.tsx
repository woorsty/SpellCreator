import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import React from "react";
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

vi.mock("@repo/i18n", () => ({
  Translator: class {
    translate(key: string) {
      return key;
    }
  },
}));

vi.mock("../../../feature/character/step-registry", () => ({
  stepRegistry: {
    [0]: ({ character, updateField }: {
      character: CharacterSheet;
      updateField: (field: string, value: unknown) => void;
    }) => (
      <input
        aria-label="name"
        value={character.name}
        onChange={(e) => updateField("name", e.target.value)}
      />
    ),
  },
}));

import { CharacterService } from "@repo/domain";
import { CharacterEditDialog } from "./CharacterEditDialog";

function makeCharacter(): CharacterSheet {
  return CharacterService.getEmptyCharacter();
}

function findSaveButton(): HTMLButtonElement {
  return Array.from(document.body.querySelectorAll("button")).find(
    (b) => /speichern/i.test(b.textContent ?? "") && !/speichere/i.test(b.textContent ?? ""),
  ) as HTMLButtonElement;
}

describe("CharacterEditDialog", () => {
  beforeEach(() => {
    saveCharacter.mockReset();
    calculateParameters.mockReset();
    saveCharacter.mockResolvedValue(undefined);
    document.body.innerHTML = "";
  });

  it("should_render_step_navigation_when_open", () => {
    render(<CharacterEditDialog character={makeCharacter()} onClose={vi.fn()} />);

    const stepButtons = Array.from(document.body.querySelectorAll("button")).filter(
      (b) => /\.(steps|title)/.test(b.textContent ?? "") || /title/i.test(b.textContent ?? ""),
    );
    expect(stepButtons.length).toBeGreaterThan(0);
    expect(document.body.textContent).toContain("basic_info");
  });

  it("should_update_name_when_input_changed", () => {
    render(<CharacterEditDialog character={makeCharacter()} onClose={vi.fn()} />);

    const input = document.body.querySelector(
      'input[aria-label="name"]',
    ) as HTMLInputElement;
    fireEvent.change(input, { target: { value: "Aragorn" } });

    expect(input.value).toBe("Aragorn");
  });

  it("should_save_and_notify_parent_when_save_clicked", async () => {
    const onClose = vi.fn();
    const onSaved = vi.fn();
    render(
      <CharacterEditDialog
        character={makeCharacter()}
        onClose={onClose}
        onSaved={onSaved}
      />,
    );

    fireEvent.click(findSaveButton());

    await vi.waitFor(() => expect(saveCharacter).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("should_show_error_when_save_fails", async () => {
    saveCharacter.mockRejectedValueOnce(new Error("Netzwerkfehler"));
    render(<CharacterEditDialog character={makeCharacter()} onClose={vi.fn()} />);

    fireEvent.click(findSaveButton());

    await vi.waitFor(() =>
      expect(document.body.textContent).toContain("Netzwerkfehler"),
    );
  });
});