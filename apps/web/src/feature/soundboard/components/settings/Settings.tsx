import React, { useCallback, useState } from "react";
import type { Sound, SoundType, Scene, AmbienceType } from "../../types";
import { DEFAULT_COLORS } from "../../types";
import { SoundImport } from "../import/SoundImport";
import { SoundBulkImport } from "../import/SoundBulkImport";

interface SettingsProps {
  onImportSound: (
    file: File,
    name: string,
    type: SoundType,
    ambienceType?: AmbienceType
  ) => void | Promise<void>;
  onImportSounds: (
    items: Array<{ file: File; name: string }>,
    type: SoundType
  ) => Promise<{
    imported: Sound[];
    failed: Array<{ file: File; message: string }>;
  }>;
  onCreateScene: (name: string, color: string, category?: string) => void;
  scenes: Scene[];
}

export function Settings({
  onImportSound,
  onImportSounds,
  onCreateScene,
  scenes,
}: SettingsProps) {
  const [soundName, setSoundName] = useState("");
  const [soundType, setSoundType] = useState<SoundType>("oneshot");
  const [ambienceType, setAmbienceType] = useState<AmbienceType>("explore");
  const [sceneName, setSceneName] = useState("");
  const [sceneCategory, setSceneCategory] = useState("");
  const [sceneColor, setSceneColor] = useState(DEFAULT_COLORS[0]);
  const [activeTab, setActiveTab] = useState<"import" | "scenes">("import");
  const [error, setError] = useState<string | null>(null);

  const handleImportSound = useCallback(async (file: File, name: string, type: SoundType) => {
    setError(null);
    await onImportSound(file, name, type, type === "ambience" ? ambienceType : undefined);
  }, [ambienceType, onImportSound]);

  const handleCreateScene = useCallback(() => {
    if (!sceneName.trim()) {
      setError("Bitte gib einen Szenennamen ein.");
      return;
    }
    setError(null);
    onCreateScene(sceneName.trim(), sceneColor, sceneCategory.trim() || undefined);
    setSceneName("");
    setSceneCategory("");
  }, [sceneName, sceneCategory, sceneColor, onCreateScene]);

  return (
    <section className="panel settings-panel">
      <h2>Einstellungen</h2>

      <div className="settings-tabs">
        <button
          className={`settings-tab ${activeTab === "import" ? "active" : ""}`}
          onClick={() => setActiveTab("import")}
        >
          Sounds importieren
        </button>
        <button
          className={`settings-tab ${activeTab === "scenes" ? "active" : ""}`}
          onClick={() => setActiveTab("scenes")}
        >
          Szenen verwalten ({scenes.length})
        </button>
      </div>

      {activeTab === "import" && (
        <div className="settings-content">
          <SoundImport onImported={handleImportSound} />

          <SoundBulkImport onImportSounds={onImportSounds} />
        </div>
      )}

      {activeTab === "scenes" && (
        <div className="settings-content">
          <p className="hint">
            Erstelle neue Szenen oder lösche bestehende. Zum Bearbeiten wähle eine Szene im Szenen-Tab.
          </p>

          <div className="form-group">
            <label className="form-label">Neue Szene</label>
            <input
              className="text-input"
              value={sceneName}
              onChange={(e) => setSceneName(e.target.value)}
              placeholder="Szenenname"
              onKeyDown={(e) => e.key === "Enter" && handleCreateScene()}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Kategorie</label>
            <input
              className="text-input"
              value={sceneCategory}
              onChange={(e) => setSceneCategory(e.target.value)}
              placeholder="z.B. Stadt, Wald, Dungeon"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Farbe</label>
            <div className="color-picker">
              {DEFAULT_COLORS.map((c) => (
                <button
                  key={c}
                  className={`color-swatch ${c === sceneColor ? "active" : ""}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setSceneColor(c)}
                  title={c}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button
              className="btn-primary"
              onClick={handleCreateScene}
              disabled={!sceneName.trim()}
            >
              Szene erstellen
            </button>
          </div>

          {scenes.length > 0 && (
            <div className="existing-scenes">
              <h3 className="section-title">Bestehende Szenen</h3>
              <ul className="scene-list">
                {scenes.map((scene) => (
                  <li key={scene.id} className="scene-item">
                    <span className="scene-name" style={{ color: scene.color }}>
                      {scene.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
