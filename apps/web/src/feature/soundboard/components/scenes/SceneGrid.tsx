import React from "react";
import type { Scene } from "../../types";
import { DEFAULT_COLORS } from "../../types";

interface SceneGridProps {
  scenes: Scene[];
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
  onCreateScene: () => void;
}

export function SceneGrid({
  scenes,
  selectedSceneId,
  onSelectScene,
  onCreateScene,
}: SceneGridProps) {
  return (
    <div className="scene-grid-panel">
      <div className="panel-header">
        <h2>Szenenauswahl</h2>
        <button className="btn-primary" onClick={onCreateScene}>
          + Neue Szene
        </button>
      </div>

      {scenes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎭</div>
          <h3>Noch keine Szenen</h3>
          <p>Erstelle deine erste Szene, um zu beginnen.</p>
        </div>
      ) : (
        <div className="scene-grid">
          {scenes.map((scene) => (
            <button
              key={scene.id}
              onClick={() => onSelectScene(scene.id)}
              className={`scene-card ${selectedSceneId === scene.id ? "selected" : ""}`}
              style={{ borderColor: scene.color }}
              aria-selected={selectedSceneId === scene.id}
            >
              <div className="scene-color-bar" style={{ backgroundColor: scene.color }} />
              <div className="scene-name">{scene.name}</div>
              <div className="scene-meta">
                <span className="scene-mode">{scene.mode}</span>
                {scene.category && <span className="scene-category">{scene.category}</span>}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}