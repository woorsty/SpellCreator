import React from "react";
import type { Tab } from "../../types";
import { TABS } from "../../types";

interface NavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

export function Nav({ activeTab, onTabChange }: NavProps) {
  return (
    <nav className="nav" role="tablist">
      {TABS.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={activeTab === tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`nav-tab ${activeTab === tab.id ? "active" : ""}`}
        >
          {tab.label}
        </button>
      ))}
    </nav>
  );
}