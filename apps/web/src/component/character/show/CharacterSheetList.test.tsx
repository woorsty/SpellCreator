import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { CharacterSheetList } from "./CharacterSheetList";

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

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("CharacterSheetList", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let confirmMock: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    document.body.innerHTML = "";
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        return jsonResponse({ ok: true });
      }
      return jsonResponse(characters);
    });
    vi.stubGlobal("fetch", fetchMock);
    confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should_render_character_names_with_delete_buttons", async () => {
    render(<CharacterSheetList />);

    expect(await screen.findByText("Aria")).not.toBeNull();
    expect(screen.getByText("Bromm")).not.toBeNull();
    expect(screen.getByLabelText("Charakter Aria löschen")).not.toBeNull();
    expect(screen.getByLabelText("Charakter Bromm löschen")).not.toBeNull();
  });

  it("should_show_species_class_and_background_for_character", async () => {
    render(<CharacterSheetList />);

    expect(
      await screen.findByText(/Elf · Kämpfer · Adliger/),
    ).not.toBeNull();
  });

  it("should_show_level_hitpoints_armor_class_initiative_xp_and_alignment", async () => {
    render(<CharacterSheetList />);

    expect(
      await screen.findByText(
        /Stufe 5 · TP 38\/44 \(\+5 temporär\) · RK 15 · Initiative \+3 · EP 6500 · Rechtschaffen Gut/,
      ),
    ).not.toBeNull();
    expect(screen.queryByText(/Ordner:/)).toBeNull();
  });

  it("should_group_characters_by_folder_structure", async () => {
    render(<CharacterSheetList />);

    expect(await screen.findByText("▼ Brudis")).not.toBeNull();
    expect(screen.getByText("Aria")).not.toBeNull();
    // Charakter ohne Ordner wird ungruppiert oberhalb angezeigt.
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_hide_folder_characters_when_folder_is_collapsed", async () => {
    render(<CharacterSheetList />);

    fireEvent.click(await screen.findByText("▼ Brudis"));

    expect(screen.getByText("▶ Brudis")).not.toBeNull();
    expect(screen.queryByText("Aria")).toBeNull();
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_render_character_without_optional_details_without_crashing", async () => {
    render(<CharacterSheetList />);

    expect(await screen.findByText("Bromm")).not.toBeNull();
    // Nur Aria (mit vollständigen Daten) hat eine Statistik-Zeile.
    expect(screen.getAllByText(/Stufe 5/)).toHaveLength(1);
  });

  it("should_position_delete_button_at_right_edge_of_card", async () => {
    render(<CharacterSheetList />);

    const button = await screen.findByLabelText("Charakter Aria löschen");
    const layout = button.parentElement;
    expect(layout?.className).toContain("justify-between");
    expect(layout?.lastElementChild).toBe(button);
    expect(button.className).toContain("shrink-0");
  });

  it("should_remove_character_from_list_when_delete_is_confirmed_and_succeeds", async () => {
    render(<CharacterSheetList />);
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.queryByText("Aria")).toBeNull();
    });
    expect(confirmMock).toHaveBeenCalledWith(
      'Charakter "Aria" wirklich löschen?',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining("/api/characters/Aria"),
      { method: "DELETE" },
    );
    expect(screen.getByText("Bromm")).not.toBeNull();
  });

  it("should_not_delete_character_when_user_cancels_confirmation", async () => {
    confirmMock.mockReturnValue(false);
    render(<CharacterSheetList />);
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    expect(screen.getByText("Aria")).not.toBeNull();
    const deleteCalls = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === "DELETE",
    );
    expect(deleteCalls).toHaveLength(0);
  });

  it("should_keep_character_and_show_error_when_delete_fails", async () => {
    fetchMock.mockImplementation(async (_url: string, init?: RequestInit) => {
      if (init?.method === "DELETE") {
        return jsonResponse({ error: "Fehler" }, false, 500);
      }
      return jsonResponse(characters);
    });
    render(<CharacterSheetList />);
    const button = await screen.findByLabelText("Charakter Aria löschen");

    fireEvent.click(button);

    expect(
      await screen.findByText(
        'Charakter "Aria" konnte nicht gelöscht werden.',
      ),
    ).not.toBeNull();
    expect(screen.getByText("Aria")).not.toBeNull();
  });
});
