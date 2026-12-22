import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { Combatant } from "@repo/domain";

const mockAdd = vi.fn();
const mockSave = vi.fn();
const mockClose = vi.fn();

vi.mock("./AddCombatantForm", () => ({
  AddCombatantForm: ({ monster, onAdd, onSave, onClose }: any) => (
    <div>
      <span>Form:{monster ? monster.name : "new"}</span>
      <button onClick={() => onAdd({ id: "x", name: "New" } as any)}>Add</button>
      <button onClick={() => onSave({ id: "x", name: "Edited" } as any)}>
        Save
      </button>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}));

import { MonsterEditModal } from "./MonsterEditModal";

const monster = { id: "m-1", name: "Goblin", type: "monster" } as Combatant;

describe("MonsterEditModal", () => {
  beforeEach(() => {
    mockAdd.mockReset();
    mockSave.mockReset();
    mockClose.mockReset();
    document.body.innerHTML = "";
  });
  it("should_render_form_with_monster_and_forward_save", () => {
    render(
      <MonsterEditModal
        monster={monster}
        onClose={mockClose}
        onAdd={mockAdd}
        onSave={mockSave}
      />,
    );

    expect(screen.getByText("Form:Goblin")).toBeTruthy();
    fireEvent.click(screen.getByText("Save"));

    expect(mockSave).toHaveBeenCalledWith({ id: "x", name: "Edited" });
    expect(mockAdd).not.toHaveBeenCalled();
  });

  it("should_forward_add_when_no_monster", () => {
    render(
      <MonsterEditModal onClose={mockClose} onAdd={mockAdd} onSave={mockSave} />,
    );

    expect(screen.getByText("Form:new")).toBeTruthy();
    fireEvent.click(screen.getByText("Add"));

    expect(mockAdd).toHaveBeenCalledWith({ id: "x", name: "New" });
    expect(mockSave).not.toHaveBeenCalled();
  });

  it("should_forward_close", () => {
    render(
      <MonsterEditModal
        monster={monster}
        onClose={mockClose}
        onAdd={mockAdd}
        onSave={mockSave}
      />,
    );

    fireEvent.click(screen.getByText("Close"));
    expect(mockClose).toHaveBeenCalledTimes(1);
  });
});