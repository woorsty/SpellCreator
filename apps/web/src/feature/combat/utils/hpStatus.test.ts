import { describe, it, expect } from "vitest";
import { getHpStatus } from "./hpStatus";

const base = { maxHp: 10, tempHp: 0, isDead: false };

describe("getHpStatus", () => {
  it("should_return_Gesund_when_above_75_percent", () => {
    expect(getHpStatus({ ...base, hp: 8 }).label).toBe("Gesund");
  });

  it("should_return_Leicht_verletzt_when_above_50_percent", () => {
    expect(getHpStatus({ ...base, hp: 6 }).label).toBe("Leicht verletzt");
  });

  it("should_return_Verletzt_when_above_25_percent", () => {
    expect(getHpStatus({ ...base, hp: 4 }).label).toBe("Verletzt");
  });

  it("should_return_Schwer_verletzt_when_at_or_below_25_percent", () => {
    expect(getHpStatus({ ...base, hp: 2 }).label).toBe("Schwer verletzt");
  });

  it("should_return_Bewusstlos_when_hp_zero_or_dead", () => {
    expect(getHpStatus({ ...base, hp: 0 }).label).toBe("Bewusstlos");
    expect(getHpStatus({ ...base, hp: 5, isDead: true }).label).toBe("Bewusstlos");
  });
});