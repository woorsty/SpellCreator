import React, { useCallback } from "react";
import type { Scene } from "../../types";

interface SceneModeControlProps {
  scene: Scene | null;
  onModeChange: (mode: "off" | "explore" | "combat") => void;
}

export function SceneModeControl({
  scene,
  onModeChange,
}: SceneModeControlProps) {
  const handleModeChange = useCallback(
    (mode: "off" | "explore" | "combat") => {
      onModeChange(mode);
    },
    [onModeChange]
  );

  if (!scene) {
    return (
      <div className="control-bar scene-mode-only">
        <div className="scene-mode-control disabled">
          <button className="mode-btn" disabled>Aus</button>
          <button className="mode-btn" disabled>Erkunden</button>
          <button className="mode-btn" disabled>Kampf</button>
        </div>
      </div>
    );
  }

  return (
    <div className="control-bar">
      <div className="scene-mode-control">
        <button
          className={`mode-btn ${scene.mode === "off" ? "active" : ""}`}
          onClick={() => handleModeChange("off")}
          aria-pressed={scene.mode === "off"}
        >
          Aus
        </button>
        <button
          className={`mode-btn ${scene.mode === "explore" ? "active" : ""}`}
          onClick={() => handleModeChange("explore")}
          aria-pressed={scene.mode === "explore"}
        >
          Erkunden
        </button>
        <button
          className={`mode-btn ${scene.mode === "combat" ? "active" : ""}`}
          onClick={() => handleModeChange("combat")}
          aria-pressed={scene.mode === "combat"}
        >
          Kampf
        </button>
      </div>
    </div>
  );
}
