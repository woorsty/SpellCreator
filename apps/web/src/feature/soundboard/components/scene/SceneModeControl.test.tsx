import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { Scene } from "../../types";
import { SceneModeControl } from "./SceneModeControl";

const baseScene: Scene = {
  id: "scene-1",
  name: "Höhle",
  color: "#ef4444",
  soundIds: [],
  mode: "off",
  createdAt: Date.now(),
};

function renderControl(props: Partial<{ scene: Scene | null }> = {}) {
  const onModeChange = vi.fn();
  return {
    ...render(
      <SceneModeControl
        scene={props.scene ?? null}
        onModeChange={onModeChange}
      />
    ),
    onModeChange,
  };
}

describe("SceneModeControl", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should_render_disabled_buttons_when_no_scene", () => {
    const { container } = renderControl({ scene: null });
    const buttons = container.querySelectorAll("button");
    buttons.forEach((btn) => {
      expect(btn.disabled).toBe(true);
    });
  });

  it("should_render_enabled_buttons_when_scene_exists", () => {
    const { container } = renderControl({ scene: baseScene });
    const buttons = container.querySelectorAll("button");
    buttons.forEach((btn) => {
      expect(btn.disabled).toBe(false);
    });
  });

  it("should_call_onModeChange_when_off_clicked", () => {
    const { onModeChange } = renderControl({ scene: baseScene });
    fireEvent.click(screen.getByText("Aus"));
    expect(onModeChange).toHaveBeenCalledWith("off");
  });

  it("should_call_onModeChange_when_explore_clicked", () => {
    const { onModeChange } = renderControl({ scene: baseScene });
    fireEvent.click(screen.getByText("Erkunden"));
    expect(onModeChange).toHaveBeenCalledWith("explore");
  });

  it("should_call_onModeChange_when_combat_clicked", () => {
    const { onModeChange } = renderControl({ scene: baseScene });
    fireEvent.click(screen.getByText("Kampf"));
    expect(onModeChange).toHaveBeenCalledWith("combat");
  });

  it("should_show_active_class_on_current_mode", () => {
    const exploreScene = { ...baseScene, mode: "explore" as const };
    const { container } = renderControl({ scene: exploreScene });
    const erkundenBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Erkunden"
    ) as HTMLButtonElement;
    expect(erkundenBtn.className).toContain("active");
    expect(erkundenBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("should_show_active_class_on_off_mode", () => {
    const { container } = renderControl({ scene: baseScene });
    const ausBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Aus"
    ) as HTMLButtonElement;
    expect(ausBtn.className).toContain("active");
    expect(ausBtn.getAttribute("aria-pressed")).toBe("true");
  });
});
