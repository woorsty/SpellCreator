import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { TABS, type Tab } from "../../types";
import { Nav } from "./Nav";

function renderNav(props: Partial<{ activeTab: Tab }> = {}) {
  const onTabChange = vi.fn();
  return {
    ...render(
      <Nav
        activeTab={props.activeTab ?? "scenes"}
        onTabChange={onTabChange}
      />
    ),
    onTabChange,
  };
}

describe("Nav", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should_render_all_tabs", () => {
    renderNav();
    TABS.forEach((t) => {
      expect(screen.getByText(t.label)).not.toBeNull();
    });
  });

  it("should_call_onTabChange_when_tab_clicked", () => {
    const { onTabChange } = renderNav();
    fireEvent.click(screen.getByText("Einstellungen"));
    expect(onTabChange).toHaveBeenCalledWith("import");
  });

  it("should_show_active_class_on_active_tab", () => {
    const { container } = renderNav({ activeTab: "import" });
    const einstellungenBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Einstellungen"
    ) as HTMLButtonElement;
    expect(einstellungenBtn.className).toContain("active");
    expect(einstellungenBtn.getAttribute("aria-pressed")).toBe("true");
  });

  it("should_not_show_active_class_on_inactive_tab", () => {
    const { container } = renderNav({ activeTab: "scenes" });
    const einstellungenBtn = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Einstellungen"
    ) as HTMLButtonElement;
    expect(einstellungenBtn.className).not.toContain("active");
    expect(einstellungenBtn.getAttribute("aria-pressed")).toBe("false");
  });

  it("should_call_onTabChange_with_correct_tab_on_click", () => {
    const { onTabChange } = renderNav({ activeTab: "scenes" });
    fireEvent.click(screen.getByText("Soundboard"));
    expect(onTabChange).toHaveBeenCalledWith("soundboard");
  });
});
