import React from "react";
import type { Scene } from "../../types";

interface SceneGridProps {
  scenes: Scene[];
  selectedSceneId: string | null;
  onSelectScene: (sceneId: string) => void;
  onCreateScene: () => void;
}

export function SceneGrid({ scenes, selectedSceneId, onSelectScene, onCreateScene }: SceneGridProps) {
  return (
    <div className="scene-grid-view">
      <div className="scene-grid-header">
        <h2>Szenen</h2>
        <button className="btn-primary create-scene-btn" onClick={onCreateScene}>
          + Neue Szene
        </button>
      </div>

      {scenes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🎭</div>
          <h2 className="empty-title">Keine Szenen vorhanden</h2>
          <p className="empty-desc">Erstelle deine erste Szene, um Sounds zu organisieren.</p>
        </div>
      ) : (
        <div className="scene-grid" role="list" aria-label="Szenenauswahl">
          {scenes.map((scene) => (
            <article
              key={scene.id}
              className={`scene-card ${scene.id === selectedSceneId ? "selected" : ""}`}
              role="listitem"
              onClick={() => onSelectScene(scene.id)}
              style={{ borderLeftColor: scene.color }}
              tabIndex={0}
              onKeyDown={(e) => e.key === "Enter" && onSelectScene(scene.id)}
            >
              <div className="scene-card-color" style={{ backgroundColor: scene.color }} />
              <div className="scene-card-content">
                <h3 className="scene-card-name">{scene.name}</h3>
                <span className="scene-card-mode">
                  {scene.mode === "explore" ? "🎵 Erkunden" : scene.mode === "combat" ? "🎵 Kampf" : "⏸ Aus"}
                </span>
              </div>
              {scene.id === selectedSceneId && (
                <div className="scene-card-check">✓</div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
