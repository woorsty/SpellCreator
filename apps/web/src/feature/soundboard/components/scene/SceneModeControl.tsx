import React from "react";
import type { Scene } from "../../types";

interface SceneModeControlProps {
  scene: Scene;
  onModeChange: (mode: "off" | "explore" | "combat") => void;
}

export function SceneModeControl({ scene, onModeChange }: SceneModeControlProps) {
  return (
    <div className="scene-mode-control" style={{ borderColor: scene.color }}>
      <span className="mode-label">Modus:</span>
      <div className="mode-buttons">
        <button
          className={`mode-btn ${scene.mode === "off" ? "active" : ""}`}
          onClick={() => onModeChange("off")}
          aria-pressed={scene.mode === "off"}
        >
          Aus
        </button>
        <button
          className={`mode-btn ${scene.mode === "explore" ? "active" : ""}`}
          onClick={() => onModeChange("explore")}
          aria-pressed={scene.mode === "explore"}
        >
          Erkunden
        </button>
        <button
          className={`mode-btn ${scene.mode === "combat" ? "active" : ""}`}
          onClick={() => onModeChange("combat")}
          aria-pressed={scene.mode === "combat"}
        >
          Kampf
        </button>
      </div>
    </div>
  );
}