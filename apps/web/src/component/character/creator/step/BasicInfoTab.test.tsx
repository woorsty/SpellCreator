import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { CharacterService } from "@repo/domain";
import { BasicInfoTab } from "./BasicInfoTab";

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("BasicInfoTab folder autocomplete", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let updateField: ReturnType<typeof vi.fn<(field: string, value: any) => void>>;

  beforeEach(() => {
    document.body.innerHTML = "";
    updateField = vi.fn((field: string, value: any) => {});
    fetchMock = vi.fn(async (url: string) => {
      const target = String(url);
      if (target.includes("/api/classes")) return jsonResponse([]);
      if (target.includes("/api/backgrounds")) return jsonResponse([]);
      if (target.endsWith("/api/characters")) {
        return jsonResponse([
          { name: "Aria", folder: "Brudis" },
          { name: "Bromm", folder: "  Alte PCs  " },
          { name: "Cia", folder: "Brudis" },
          { name: "Dora", folder: "" },
          { name: "Edda" },
        ]);
      }
      return jsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should_offer_existing_folders_sorted_and_deduplicated_as_autocomplete", async () => {
    render(
      <BasicInfoTab
        character={CharacterService.getEmptyCharacter()}
        updateField={updateField}
      />,
    );

    const input = await screen.findByPlaceholderText("Ordner (optional)");
    await waitFor(() => {
      const datalist = document.querySelector("datalist");
      expect(datalist?.querySelectorAll("option")).toHaveLength(2);
    });

    const datalist = document.querySelector("datalist");
    expect(datalist).not.toBeNull();
    expect(input.getAttribute("list")).toBe(datalist?.id);
    const values = Array.from(datalist?.querySelectorAll("option") ?? []).map(
      (option) => option.getAttribute("value"),
    );
    expect(values).toEqual(["Alte PCs", "Brudis"]);
  });

  it("should_report_typed_folder_value_when_input_changes", async () => {
    render(
      <BasicInfoTab
        character={CharacterService.getEmptyCharacter()}
        updateField={updateField}
      />,
    );

    const input = await screen.findByPlaceholderText("Ordner (optional)");
    fireEvent.change(input, { target: { value: "Brandneu" } });

    expect(updateField).toHaveBeenCalledWith("folder", "Brandneu");
  });
});
