import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import CharacterCreator from "./CharacterCreator";

function jsonResponse(body: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as Response;
}

describe("CharacterCreator", () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let confirmMock: ReturnType<typeof vi.spyOn>;
  let existingCharacters: { name: string }[];
  let saveShouldFail: boolean;

  beforeEach(() => {
    document.body.innerHTML = "";
    existingCharacters = [];
    saveShouldFail = false;
    fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      const target = String(url);
      if (init?.method === "POST") {
        return saveShouldFail
          ? jsonResponse({ error: "Fehler" }, false, 500)
          : jsonResponse({ ok: true });
      }
      if (target.includes("/api/classes")) return jsonResponse([]);
      if (target.includes("/api/backgrounds")) return jsonResponse([]);
      if (target.includes("/api/spells")) return jsonResponse([]);
      if (target.endsWith("/api/characters")) {
        return jsonResponse(existingCharacters);
      }
      return jsonResponse({});
    });
    vi.stubGlobal("fetch", fetchMock);
    confirmMock = vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  function renderCreator() {
    return render(
      <MemoryRouter initialEntries={["/character/creator"]}>
        <Routes>
          <Route path="/character/creator" element={<CharacterCreator />} />
          <Route
            path="/character/show"
            element={<div>Charakterübersicht</div>}
          />
        </Routes>
      </MemoryRouter>,
    );
  }

  async function enterName(name: string) {
    const input = await screen.findByPlaceholderText("Name");
    fireEvent.change(input, { target: { value: name } });
  }

  function postCalls() {
    return fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === "POST",
    );
  }

  it("should_disable_back_button_on_first_step_and_enable_next_button", async () => {
    renderCreator();

    const backButton = await screen.findByRole("button", { name: "Zurück" });
    const nextButton = screen.getByRole("button", { name: "Weiter" });
    expect(backButton).toHaveProperty("disabled", true);
    expect(nextButton).toHaveProperty("disabled", false);
    expect(
      screen.getByRole("heading", { name: "Charakterdaten" }),
    ).not.toBeNull();
  });

  it("should_fix_footer_to_bottom_of_viewport", async () => {
    renderCreator();

    const backButton = await screen.findByRole("button", { name: "Zurück" });
    const footer = backButton.parentElement as HTMLElement;
    expect(footer.style.position).toBe("sticky");
    expect(footer.style.bottom).not.toBe("");
  });

  it("should_go_to_next_step_when_weiter_clicked_and_back_when_zurueck_clicked", async () => {
    renderCreator();

    fireEvent.click(
      await screen.findByRole("button", { name: "Weiter" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Talente", level: 3 }),
    ).not.toBeNull();
    expect(
      screen.getByRole("button", { name: "Zurück" }),
    ).toHaveProperty("disabled", false);

    fireEvent.click(screen.getByRole("button", { name: "Zurück" }));
    expect(
      await screen.findByRole("heading", { name: "Charakterdaten" }),
    ).not.toBeNull();
  });

  it("should_navigate_to_overview_when_abbrechen_clicked", async () => {
    renderCreator();

    fireEvent.click(
      await screen.findByRole("button", { name: "Abbrechen" }),
    );

    expect(await screen.findByText("Charakterübersicht")).not.toBeNull();
    expect(postCalls()).toHaveLength(0);
  });

  it("should_save_new_character_without_overwrite_confirm_and_navigate_to_overview", async () => {
    renderCreator();
    await enterName("Aria");

    fireEvent.click(screen.getByRole("button", { name: "Fertig" }));

    expect(await screen.findByText("Charakterübersicht")).not.toBeNull();
    expect(confirmMock).not.toHaveBeenCalled();
    expect(postCalls()).toHaveLength(1);
    expect(postCalls()[0][0]).toEqual(
      expect.stringContaining("/api/characters/Aria"),
    );
  });

  it("should_ask_for_overwrite_confirmation_when_character_already_exists", async () => {
    existingCharacters = [{ name: "Aria" }];
    confirmMock.mockReturnValue(false);
    renderCreator();
    await enterName("Aria");

    fireEvent.click(screen.getByRole("button", { name: "Fertig" }));

    await waitFor(() => expect(confirmMock).toHaveBeenCalled());
    expect(postCalls()).toHaveLength(0);
    expect(screen.queryByText("Charakterübersicht")).toBeNull();
  });

  it("should_save_existing_character_after_overwrite_confirmation", async () => {
    existingCharacters = [{ name: "Aria" }];
    renderCreator();
    await enterName("Aria");

    fireEvent.click(screen.getByRole("button", { name: "Fertig" }));

    expect(await screen.findByText("Charakterübersicht")).not.toBeNull();
    expect(confirmMock).toHaveBeenCalled();
    expect(postCalls()).toHaveLength(1);
  });

  it("should_show_error_and_stay_when_saving_fails", async () => {
    saveShouldFail = true;
    renderCreator();
    await enterName("Aria");

    fireEvent.click(screen.getByRole("button", { name: "Fertig" }));

    expect(
      await screen.findByText("Fehler beim Speichern"),
    ).not.toBeNull();
    expect(screen.queryByText("Charakterübersicht")).toBeNull();
  });
});
