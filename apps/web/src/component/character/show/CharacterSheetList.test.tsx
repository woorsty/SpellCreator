import type { CharacterSheet, Combatant } from "@repo/domain";
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { CharacterSheetList } from "./CharacterSheetList";
import {
  exportCharacter,
  exportBundle,
} from "../../../feature/combat/utils/export";

const characters = [
  {
    name: "Aria",
    level: 5,
    xp: 6500,
    armorClass: 15,
    currentHitpoints: 38,
    maxHitpoints: 44,
    temporaryHitpoints: 5,
    initiative: 3,
    alignment: "lawful_good",
    folder: "Brudis",
    characterClass: { id: "fighter" },
    species: { id: "elf" },
    background: { id: "noble" },
    subclass: null,
  },
  { name: "Bromm" },
] as never[];

const monsters: Combatant[] = [];
const encounters = [] as never[];

function makeMonster(overrides: Partial<Combatant> = {}): Combatant {
  return {
    id: "m1",
    name: "Test Monster",
    type: "monster",
    initiative: 0,
    initiativeBonus: 0,
    hp: 7,
    maxHp: 7,
    tempHp: 0,
    armorClass: 15,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    senses: [],
    turnOrder: 0,
    source: "custom",
    ...overrides,
  } as Combatant;
}

const mockStore = {
  creatures: characters,
  fetchCreatures: vi.fn(),
  deleteCharacter: vi.fn(),
  monsters,
  encounters,
};

vi.mock("../../../feature/combat/combatStore", () => ({
  useCombatStore: vi.fn((selector) => selector(mockStore)),
}));

vi.mock("../../../feature/combat/utils/export", () => ({
  exportCharacter: vi.fn(),
  exportBundle: vi.fn(),
}));

function renderList() {
  return render(
    <MemoryRouter initialEntries={["/character/show"]}>
      <CharacterSheetList />
    </MemoryRouter>,
  );
}

describe("CharacterSheetList", () => {
  let confirmMock: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    document.body.innerHTML = "";
    vi.clearAllMocks();
    mockStore.creatures = [...characters];
    confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("should_render_character_names_with_delete_buttons", async () => {
    renderList();

    expect(await screen.findByText("Aria")).not.toBeNull();
    expect(screen.getByText("Bromm")).not.toBeNull();
    expect(screen.getByLabelText("Charakter Aria löschen")).not.toBeNull();
    expect(screen.getByLabelText("Charakter Bromm löschen")).not.toBeNull();
  });

  it("should_show_species_class_and_background_for_character", async () => {
    renderList();

    expect(
      await screen.findByText(/Elf · Kämpfer · Adliger/),
    ).not.toBeNull();
  });

  it("should_show_level_hitpoints_armor_class_initiative_xp_and_alignment", async () => {
    renderList();

    expect(
      await screen.findByText(
        /Stufe 5 · TP 38\/44 \(\+5 temporär\) · RK 15 · Initiative \+3 · EP 6500 · Rechtschaffen Gut/,
      ),
    ).not.toBeNull();
    expect(screen.queryByText(/Ordner:/)).toBeNull();
  });

  it("should_group_characters_by_folder_structure", async () => {
    renderList();

    expect(await screen.findByText("▼ Brudis")).not.toBeNull();
    expect(screen.getByText("Aria")).not.toBeNull();
    // Charakter ohne Ordner wird ungruppiert oberhalb angezeigt.
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_hide_folder_characters_when_folder_is_collapsed", async () => {
    renderList();

    fireEvent.click(await screen.findByText("▼ Brudis"));

    expect(screen.getByText("▶ Brudis")).not.toBeNull();
    expect(screen.queryByText("Aria")).toBeNull();
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_render_character_without_optional_details_without_crashing", async () => {
    renderList();

    expect(await screen.findByText("Bromm")).not.toBeNull();
    // Nur Aria (mit vollständigen Daten) hat eine Statistik-Zeile.
    expect(screen.getAllByText(/Stufe 5/)).toHaveLength(1);
  });

  it("should_position_delete_button_at_right_edge_of_card", async () => {
    renderList();

    const button = await screen.findByLabelText("Charakter Aria löschen");
    const buttonContainer = button.parentElement;
    const cardLayout = buttonContainer?.parentElement;
    expect(cardLayout?.className).toContain("justify-between");
    expect(buttonContainer?.lastElementChild).toBe(button);
    expect(button.className).toContain("shrink-0");
  });

  it("should_remove_character_from_list_when_delete_is_confirmed_and_succeeds", async () => {
    renderList();
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    await waitFor(() => {
      expect(mockStore.deleteCharacter).toHaveBeenCalledWith("Aria");
    });
    expect(confirmMock).toHaveBeenCalledWith(
      'Charakter "Aria" wirklich löschen?',
    );
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_not_delete_character_when_user_cancels_confirmation", async () => {
    confirmMock.mockReturnValue(false);
    renderList();
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    expect(screen.getByText("Aria")).not.toBeNull();
    expect(mockStore.deleteCharacter).not.toHaveBeenCalled();
  });

  it("should_keep_character_and_show_error_when_delete_fails", async () => {
    mockStore.deleteCharacter.mockRejectedValueOnce(new Error("Fehler"));
    renderList();
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    expect(
      await screen.findByText(
        'Charakter "Aria" konnte nicht gelöscht werden.',
      ),
    ).not.toBeNull();
    expect(screen.getByText("Aria")).not.toBeNull();
  });

  it("should_render_create_character_button", () => {
    renderList();

    expect(
      screen.getByRole("button", { name: "Neuen Charakter erstellen" }),
    ).not.toBeNull();
  });

  it("should_navigate_to_creator_when_create_character_button_clicked", () => {
    render(
      <MemoryRouter initialEntries={["/character/show"]}>
        <Routes>
          <Route path="/character/show" element={<CharacterSheetList />} />
          <Route
            path="/character/creator"
            element={<div data-testid="creator-page">Erstellen</div>}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Neuen Charakter erstellen" }));

    expect(screen.getByTestId("creator-page")).not.toBeNull();
  });

  it("should_render_export_character_button_per_character", async () => {
    renderList();

    const exportButton = await screen.findByLabelText("Charakter Aria exportieren");
    expect(exportButton).not.toBeNull();
  });

  it("should_call_export_character_when_individual_export_button_clicked", async () => {
    renderList();

    const exportButton = await screen.findByLabelText("Charakter Aria exportieren");
    fireEvent.click(exportButton);

    expect(vi.mocked(exportCharacter)).toHaveBeenCalledWith(
      expect.objectContaining({ name: "Aria" }),
    );
  });

  it("should_render_export_all_data_button", () => {
    renderList();

    expect(
      screen.getByRole("button", { name: "Alle Daten exportieren" }),
    ).not.toBeNull();
  });

  it("should_call_export_bundle_when_export_all_clicked", () => {
    renderList();

    fireEvent.click(screen.getByRole("button", { name: "Alle Daten exportieren" }));

    expect(vi.mocked(exportBundle)).toHaveBeenCalledWith(
      characters,
      monsters,
      encounters,
    );
  });

  it("should_exclude_imported_monsters_when_exporting_all_data", () => {
    const importedMonster = { ...makeMonster(), source: "imported" as const, name: "Goblin" };
    const customMonster = { ...makeMonster(), source: "custom" as const, name: "Orc" };
    mockStore.monsters = [importedMonster, customMonster];

    renderList();

    fireEvent.click(screen.getByRole("button", { name: "Alle Daten exportieren" }));

    expect(vi.mocked(exportBundle)).toHaveBeenCalledWith(
      characters,
      [customMonster],
      encounters,
    );
  });
});
