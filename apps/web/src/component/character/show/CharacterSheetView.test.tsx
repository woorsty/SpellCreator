import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { CharacterService } from "@repo/domain";
import type { CharacterSheet } from "@repo/domain";

// Replace the full editor with a stub that mimics its contract:
// onSaved(savedCharacter) is awaited, then onClose() is called.
vi.mock("../../../feature/combat/components/CharacterEditDialog", () => ({
  CharacterEditDialog: ({
    character,
    onClose,
    onSaved,
  }: {
    character: CharacterSheet;
    onClose: () => void;
    onSaved?: (character: CharacterSheet) => void | Promise<void>;
  }) => (
    <div>
      <span>Dialog für {character.name}</span>
      <button
        type="button"
        onClick={async () => {
          await onSaved?.({ ...character, name: "Bromm" });
          onClose();
        }}
      >
        Speichern
      </button>
      <button type="button" onClick={onClose}>
        Abbrechen
      </button>
    </div>
  ),
}));

import { CharacterSheetView } from "./CharacterSheetView";

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

function renderView() {
  return render(
    <MemoryRouter initialEntries={["/character/show/Aria"]}>
      <Routes>
        <Route path="/character/show/:name" element={<CharacterSheetView />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("CharacterSheetView", () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    document.body.innerHTML = "";
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === "DELETE" || init?.method === "POST") {
        return jsonResponse({ ok: true });
      }
      const name = decodeURIComponent(String(url).split("/").pop() ?? "");
      const character = CharacterService.getEmptyCharacter();
      character.name = name;
      return jsonResponse(character);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should_show_edit_button_and_open_editor_when_clicked", async () => {
    renderView();

    const editButton = await screen.findByRole("button", {
      name: "Charakter bearbeiten",
    });
    expect(screen.queryByText(/Dialog für/)).toBeNull();

    fireEvent.click(editButton);

    expect(await screen.findByText("Dialog für Aria")).not.toBeNull();
  });

  it("should_close_editor_without_deleting_when_cancelled", async () => {
    renderView();

    fireEvent.click(
      await screen.findByRole("button", { name: "Charakter bearbeiten" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Abbrechen" }),
    );

    await waitFor(() => {
      expect(screen.queryByText(/Dialog für/)).toBeNull();
    });
    expect(screen.getByText("Aria")).not.toBeNull();
    const deleteCalls = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === "DELETE",
    );
    expect(deleteCalls).toHaveLength(0);
  });

  it("should_delete_old_character_and_show_new_name_when_saved_with_new_name", async () => {
    renderView();

    fireEvent.click(
      await screen.findByRole("button", { name: "Charakter bearbeiten" }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Speichern" }),
    );

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining("/api/characters/Aria"),
        { method: "DELETE" },
      );
    });
    expect(await screen.findByText("Bromm")).not.toBeNull();
    expect(screen.queryByText(/Dialog für/)).toBeNull();
  });
});
