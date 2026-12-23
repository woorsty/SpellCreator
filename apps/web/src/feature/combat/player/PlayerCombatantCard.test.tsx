import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { Combatant } from "@repo/domain";
import { PlayerCombatantCard } from "./PlayerCombatantCard";

const mocks = vi.hoisted(() => ({
  updateCombatant: vi.fn(),
  updateCharacter: vi.fn(),
  uploadCharacterImage: vi.fn(),
}));

vi.mock("../combatStore", () => ({
  useCombatStore: (selector?: any) => {
    const state = {
      updateCombatant: mocks.updateCombatant,
      updateCharacter: mocks.updateCharacter,
      creatures: [],
    };
    return selector ? selector(state) : state;
  },
}));

vi.mock("../../../api/creature-api", () => ({
  CreatureApi: {
    uploadCharacterImage: mocks.uploadCharacterImage,
  },
}));

const baseCombatant: Combatant = {
  id: "c-1",
  name: "Testheld",
  type: "player",
  initiative: 12,
  hp: 30,
  maxHp: 30,
  tempHp: 0,
  armorClass: 15,
  isDead: false,
  conditions: [],
  turnOrder: 0,
} as any;

function renderCard(combatant: Combatant = baseCombatant) {
  return render(
    <PlayerCombatantCard combatant={combatant} isActive={false} isDead={false} />,
  );
}

describe("PlayerCombatantCard", () => {
  beforeEach(() => {
    mocks.updateCombatant.mockReset();
    mocks.updateCharacter.mockReset();
    mocks.uploadCharacterImage.mockReset();
    document.body.innerHTML = "";
  });

  it("renders combatant name and type badge", () => {
    renderCard();
    expect(screen.getByText("Testheld")).toBeTruthy();
    expect(screen.getByText("Spieler")).toBeTruthy();
  });

  it("renders initiative badge", () => {
    renderCard();
    expect(screen.getByText("12")).toBeTruthy();
  });

  it("shows upload placeholder when no image", () => {
    renderCard();
    expect(screen.getByText("+")).toBeTruthy();
  });

  it("opens file input when clicking on image area", () => {
    renderCard();
    const placeholder = screen.getByText("+");
    const imageArea = placeholder.closest("div");
    fireEvent.click(imageArea!);
    const fileInput = document.querySelector('input[type="file"]');
    expect(fileInput).toBeTruthy();
  });

  it("calls upload API and updates combatant on crop confirm", async () => {
    mocks.uploadCharacterImage.mockResolvedValue({
      ok: true,
      url: "https://example.com/image.png",
    });
    renderCard();
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["dummy"], "test.png", { type: "image/png" });
    Object.defineProperty(fileInput, "files", { value: [file] });
    fireEvent.change(fileInput);

    // Wait for crop dialog to appear, then confirm
    await vi.waitFor(() => {
      expect(screen.getByRole("button", { name: /Übernehmen/i })).toBeTruthy();
    });
    fireEvent.click(screen.getByRole("button", { name: /Übernehmen/i }));

    await vi.waitFor(() => {
      expect(mocks.updateCombatant).toHaveBeenCalled();
    });
    expect(mocks.updateCombatant).toHaveBeenCalledWith("c-1", {
      imageUrl: "https://example.com/image.png",
    });
    expect(mocks.updateCharacter).toHaveBeenCalledWith("Testheld", {
      imageUrl: "https://example.com/image.png",
    });
  });
});
