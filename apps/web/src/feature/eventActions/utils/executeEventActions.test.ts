import { afterEach, describe, expect, it, vi } from "vitest";
import type { ActionContext } from "../types";
import type { ActionEntry, Combatant } from "@repo/domain";
import { executeEventActions } from "./executeEventActions";

function makeContext(): ActionContext {
  const combatant: Combatant = {
    id: "combatant-1",
    name: "Aragorn",
    type: "player",
    initiative: 5,
    initiativeBonus: 0,
    hp: 10,
    maxHp: 20,
    tempHp: 0,
    armorClass: 16,
    conditions: [],
    isDead: false,
    isConcentrating: false,
    turnOrder: 0,
    senses: [],
  };
  const action: ActionEntry = { name: "Feuertod", description: "Feuer" };
  return { combatant, action, actionType: "action" };
}

describe("executeEventActions", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("should_execute_http_requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 204,
      text: async () => "",
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await executeEventActions(
      [
        {
          type: "http.request",
          url: "https://example.com/hook",
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: { event: "feuertod" },
        },
      ],
      makeContext(),
    );

    expect(fetchMock).toHaveBeenCalledWith(
      "https://example.com/hook",
      expect.objectContaining({ method: "POST" }),
    );
    expect(result).toEqual({ failed: 0 });
  });

  it("should_count_failed_http_requests_and_continue", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 500, text: async () => "boom" })
      .mockResolvedValueOnce({ ok: true, status: 204, text: async () => "" });
    vi.stubGlobal("fetch", fetchMock);
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await executeEventActions(
      [
        {
          type: "http.request",
          url: "https://example.com/fail",
          method: "GET",
        },
        {
          type: "http.request",
          url: "https://example.com/ok",
          method: "GET",
        },
      ],
      makeContext(),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result).toEqual({ failed: 1 });
    expect(errorSpy).toHaveBeenCalled();
  });

  it("should_not_execute_custom_actions_inline", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const result = await executeEventActions(
      [{ type: "custom", code: "throw new Error('should not run')" }],
      makeContext(),
    );

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result).toEqual({ failed: 0 });
  });
});