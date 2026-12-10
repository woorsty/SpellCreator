import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { CharacterService, DamageType } from "@repo/domain";
import { AttacksTab } from "./AttacksTab";

describe("AttacksTab", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("should_offer_energy_as_damage_type_option", () => {
    render(
      <AttacksTab
        character={CharacterService.getEmptyCharacter()}
        updateField={vi.fn()}
      />,
    );

    expect(DamageType.ENERGY).toBe("energy");
    const option = document.querySelector(
      'option[value="energy"]',
    ) as HTMLOptionElement | null;
    expect(option).not.toBeNull();
    expect(option?.textContent).toBe("Energie");
  });
});
