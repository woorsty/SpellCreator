import React, { useCallback, useState } from "react";
import type { SoundType } from "../../types";

interface SoundImportProps {
  onImported: (
    file: File,
    name: string,
    type: SoundType
  ) => void | Promise<void>;
}

export function SoundImport({ onImported }: SoundImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<SoundType>("oneshot");
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0] ?? null;
    setFile(f);
    if (f) {
      setName(f.name.replace(/\.[^/.]+$/, ""));
      setError(null);
    }
  }, []);

  const handleImport = useCallback(async () => {
    if (!file) {
      setError("Bitte wähle eine Audiodatei aus.");
      return;
    }

    setError(null);
    await onImported(file, name, type);
  }, [file, name, type, onImported]);

  return (
    <section className="panel import-panel">
      <h2>Sound importieren</h2>
      <p className="hint">
        Unterstützte Formate: MP3, WAV, OGG, M4A. Sounds werden lokal im Browser gespeichert.
        Die Szene wird im Szenen-Editor zugeordnet.
      </p>

      <div className="form-group">
        <label className="form-label">Datei</label>
        <input
          data-testid="file-input"
          type="file"
          accept="audio/*"
          onChange={handleFileChange}
        />
        {file && <span className="file-info">{file.name}</span>}
      </div>

      <div className="form-group">
        <label className="form-label">Name</label>
        <input
          className="text-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Sound-Name"
        />
      </div>

      <div className="form-group">
        <label className="form-label">Typ</label>
        <div className="toggle-group">
          <button
            className={`toggle-btn ${type === "oneshot" ? "active" : ""}`}
            onClick={() => setType("oneshot")}
            aria-pressed={type === "oneshot"}
          >
            🔔 Einmalig (One-Shot)
          </button>
          <button
            className={`toggle-btn ${type === "ambience" ? "active" : ""}`}
            onClick={() => setType("ambience")}
            aria-pressed={type === "ambience"}
          >
            🔄 Dauerschleife (Ambience)
          </button>
        </div>
        <p className="type-hint">
          {type === "oneshot"
            ? "Wird im Soundboard als klickbares Pad abgespielt."
            : "Wird als zufällige Playlist im Loop in der Szene abgespielt."}
        </p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <div className="form-actions">
        <button
          className="btn-primary"
          onClick={handleImport}
          disabled={!file}
        >
          Sound importieren
        </button>
      </div>
    </section>
  );
}
