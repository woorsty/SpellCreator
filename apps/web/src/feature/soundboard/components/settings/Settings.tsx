import React, { useState, useRef, useCallback } from "react";
import type { Scene, SoundType, AmbienceType } from "../../types";

interface SettingsProps {
  onImportSound: (
    file: File,
    name: string,
    type: SoundType,
    ambienceType?: AmbienceType
  ) => Promise<void>;
  onCreateScene: (name: string, color: string, category?: string) => void;
  scenes: Scene[];
}

export function Settings({ onImportSound, onCreateScene, scenes }: SettingsProps) {
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importName, setImportName] = useState("");
  const [importType, setImportType] = useState<SoundType>("oneshot");
  const [importAmbienceType, setImportAmbienceType] = useState<AmbienceType>("explore");
  const [importing, setImporting] = useState(false);
  const [createSceneName, setCreateSceneName] = useState("");
  const [createSceneColor, setCreateSceneColor] = useState("#6366f1");
  const [showExport, setShowExport] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImport = useCallback(async () => {
    if (!importFile) return;
    setImporting(true);
    try {
      await onImportSound(importFile, importName, importType, importAmbienceType);
      setImportFile(null);
      setImportName("");
    } catch (err) {
      alert("Import fehlgeschlagen: " + (err as Error).message);
    } finally {
      setImporting(false);
    }
  }, [importFile, importName, importType, importAmbienceType, onImportSound]);

  const handleCreateScene = useCallback(() => {
    if (!createSceneName.trim()) return;
    onCreateScene(createSceneName.trim(), createSceneColor);
    setCreateSceneName("");
  }, [createSceneName, createSceneColor, onCreateScene]);

  const handleExportClick = useCallback(async () => {
    // This will be implemented by the parent
  }, []);

  const handleImportDatabase = useCallback(async () => {
    // This will be implemented by the parent
  }, []);

  return (
    <div className="settings-panel">
      <h2>Einstellungen</h2>

      <section className="panel">
        <h3>Sound importieren</h3>
        <div className="form-group">
          <label className="form-label">Datei</label>
          <div className="file-input-wrapper">
            <input
              type="file"
              ref={fileInputRef}
              accept="audio/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  setImportFile(file);
                  setImportName(file.name.replace(/\.[^/.]+$/, ""));
                }
              }}
            />
            <span className="file-input-label">
              {importFile ? importFile.name : "Datei auswählen…"}
            </span>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Name</label>
          <input
            className="text-input"
            value={importName}
            onChange={(e) => setImportName(e.target.value)}
            placeholder="Sound-Name"
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label className="form-label">Typ</label>
            <select
              className="text-input"
              value={importType}
              onChange={(e) => setImportType(e.target.value as SoundType)}
            >
              <option value="oneshot">One-Shot</option>
              <option value="ambience">Ambience</option>
            </select>
          </div>
          {importType === "ambience" && (
            <div className="form-group">
              <label className="form-label">Ambience-Typ</label>
              <select
                className="text-input"
                value={importAmbienceType}
                onChange={(e) => setImportAmbienceType(e.target.value as AmbienceType)}
              >
                <option value="explore">Erkunden</option>
                <option value="combat">Kampf</option>
              </select>
            </div>
          )}
        </div>

        <button
          className="btn-primary"
          onClick={handleImport}
          disabled={!importFile || importing}
        >
          {importing ? "Importiere…" : "Importieren"}
        </button>
      </section>

      <section className="panel">
        <h3>Neue Szene erstellen</h3>
        <div className="form-group">
          <label className="form-label">Name</label>
          <input
            className="text-input"
            value={createSceneName}
            onChange={(e) => setCreateSceneName(e.target.value)}
            placeholder="Szene-Name"
            onKeyDown={(e) => e.key === "Enter" && handleCreateScene()}
          />
        </div>
        <div className="form-group">
          <label className="form-label">Farbe</label>
          <input
            type="color"
            className="color-input"
            value={createSceneColor}
            onChange={(e) => setCreateSceneColor(e.target.value)}
          />
        </div>
        <button className="btn-primary" onClick={handleCreateScene} disabled={!createSceneName.trim()}>
          Szene erstellen
        </button>
      </section>

      <section className="panel">
        <h3>Datenbank</h3>
        <div className="db-actions">
          <button className="btn-secondary" onClick={handleExportClick}>
            Datenbank exportieren
          </button>
          <button className="btn-secondary" onClick={handleImportDatabase}>
            Datenbank importieren
          </button>
        </div>
      </section>
    </div>
  );
}