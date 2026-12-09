import React, { useCallback } from "react";
import { TABS, type Tab } from "../../types";

interface NavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function Nav({ activeTab, onTabChange }: NavProps) {
  const go = useCallback((tab: Tab) => onTabChange(tab), [onTabChange]);

  return (
    <nav className="nav">
      {TABS.map((t) => (
        <button
          key={t.id}
          className={`nav-tab ${activeTab === t.id ? "active" : ""}`}
          onClick={() => go(t.id)}
          aria-pressed={activeTab === t.id}
        >
          {t.label}
        </button>
      ))}
    </nav>
  );
}
