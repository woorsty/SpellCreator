import React, { useCallback, useRef, useState } from "react";
import type { Sound, SoundType } from "../../types";

interface FileItem {
  file: File;
  name: string;
  url: string;
  playing: boolean;
}

interface SoundBulkImportProps {
  onImportSounds: (
    items: Array<{ file: File; name: string }>,
    type: SoundType
  ) => Promise<{
    imported: Sound[];
    failed: Array<{ file: File; message: string }>;
  }>;
}

export function SoundBulkImport({ onImportSounds }: SoundBulkImportProps) {
  const [fileItems, setFileItems] = useState<FileItem[]>([]);
  const [type, setType] = useState<SoundType>("oneshot");
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{
    imported: Sound[];
    failed: Array<{ file: File; message: string }>;
  } | null>(null);
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.files ? Array.from(e.target.files) : [];
    const items: FileItem[] = next.map((f) => ({
      file: f,
      name: f.name.replace(/\.[^/.]+$/, ""),
      url: URL.createObjectURL(f),
      playing: false,
    }));
    setFileItems(items);
    setError(null);
    setResult(null);
  }, []);

  const handleNameChange = useCallback(
    (index: number, value: string) => {
      setFileItems((prev) => {
        const next = [...prev];
        next[index] = { ...next[index], name: value.trim() || next[index].file.name.replace(/\.[^/.]+$/, "") };
        return next;
      });
    },
    []
  );

  const handleRemoveFile = useCallback((index: number) => {
    setFileItems((prev) => {
      const next = [...prev];
      const item = next[index];
      URL.revokeObjectURL(item.url);
      const audio = audioRefs.current.get(item.file.name);
      if (audio) {
        audio.pause();
        audio.src = "";
        audioRefs.current.delete(item.file.name);
      }
      next.splice(index, 1);
      return next;
    });
  }, []);

  const handleTogglePlay = useCallback((index: number) => {
    setFileItems((prev) => {
      const item = prev[index];
      if (item.playing) {
        const audio = audioRefs.current.get(item.file.name);
        if (audio) {
          audio.pause();
          audio.src = "";
          audioRefs.current.delete(item.file.name);
        }
        const next = [...prev];
        next[index] = { ...item, playing: false };
        return next;
      }

      const audio = new Audio(item.url);
      audio.loop = false;
      audio.volume = 1;
      audioRefs.current.set(item.file.name, audio);
      audio.onended = () => {
        audioRefs.current.delete(item.file.name);
        setFileItems((p) => {
          const n = [...p];
          const it = n.find((x) => x.file.name === item.file.name);
          if (it) it.playing = false;
          return n;
        });
      };
      audio.onerror = () => {
        audioRefs.current.delete(item.file.name);
        setFileItems((p) => {
          const n = [...p];
          const it = n.find((x) => x.file.name === item.file.name);
          if (it) it.playing = false;
          return n;
        });
      };
      try {
        audio.play();
      } catch {
        // play() may not be available in all environments (e.g. jsdom)
        audioRefs.current.delete(item.file.name);
        setFileItems((p) => {
          const n = [...p];
          const it = n.find((x) => x.file.name === item.file.name);
          if (it) it.playing = false;
          return n;
        });
      }

      const next = [...prev];
      next[index] = { ...item, playing: true };
      return next;
    });
  }, []);

  const handleImport = useCallback(async () => {
    if (fileItems.length === 0) {
      setError("Bitte wähle mindestens eine Audiodatei aus.");
      return;
    }

    setError(null);
    setResult(null);
    setImporting(true);

    // Alle laufenden Vorschaudaten stoppen
    audioRefs.current.forEach((audio) => {
      audio.pause();
      audio.src = "";
    });
    audioRefs.current.clear();

    try {
      const items = fileItems.map(({ file, name }) => ({ file, name }));
      const res = await onImportSounds(items, type);
      setResult(res);

      if (res.failed.length > 0) {
        setError(
          `${res.failed.length} von ${fileItems.length} Datei(en) konnten nicht importiert werden.`
        );
      }
    } catch (err) {
      setError("Bulk-Import fehlgeschlagen: " + (err as Error).message);
    } finally {
      setImporting(false);
    }
  }, [fileItems, type, onImportSounds]);

  const handleClear = useCallback(() => {
    fileItems.forEach((item) => URL.revokeObjectURL(item.url));
    audioRefs.current.forEach((audio) => {
      audio.pause();
      audio.src = "";
    });
    audioRefs.current.clear();
    setFileItems([]);
    setError(null);
    setResult(null);
  }, [fileItems]);

  return (
    <section className="panel bulk-import-panel">
      <h2>Mehrere Sounds importieren</h2>
      <p className="hint">
        Wähle mehrere Audiodateien aus (MP3, WAV, OGG, M4A). Passe bei Bedarf die
        Namen an und spiele sie vor dem Import vorab ab. Sie werden als One-Shots
        ins System importiert und sind keiner Szene zugeordnet. Die Szene kannst du
        später im Szenen-Editor zuweisen.
      </p>

      <div className="form-group">
        <label className="form-label">Dateien</label>
        <input
          data-testid="bulk-file-input"
          type="file"
          accept="audio/*"
          multiple
          onChange={handleFileChange}
        />
        {fileItems.length > 0 && (
          <ul className="file-list">
            {fileItems.map((item, index) => (
              <li key={`${item.file.name}-${item.file.size}`} className="file-list-item">
                <div className="file-name-input-wrap">
                  <input
                    className="file-name-input"
                    value={item.name}
                    onChange={(e) => handleNameChange(index, e.target.value)}
                    placeholder={item.file.name.replace(/\.[^/.]+$/, "")}
                    title="Sound-Name"
                  />
                </div>
                <div className="file-info">
                  {item.file.name} &middot; {(item.file.size / 1024).toFixed(1)} KB
                </div>
                <div className="file-actions">
                  <button
                    className={`icon-btn ${item.playing ? "danger" : "play"}`}
                    onClick={() => handleTogglePlay(index)}
                    aria-pressed={item.playing}
                    title={item.playing ? "Stoppen" : "Vorspielen"}
                    aria-label={item.playing ? "Stoppen" : "Vorspielen"}
                  >
                    {item.playing ? "⏹" : "▶"}
                  </button>
                  <button
                    className="icon-btn remove"
                    onClick={() => handleRemoveFile(index)}
                    title="Entfernen"
                    aria-label="Entfernen"
                  >
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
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
          One-Shots werden als klickbare Pads im Soundboard abgespielt. Ambience-Sounds
          laufen als Dauerschleife in einer Szene.
        </p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {result && (
        <div className="import-result">
          {result.imported.length > 0 && (
            <div className="import-success">
              ✅ {result.imported.length} Sound(e) importiert
            </div>
          )}
          {result.failed.length > 0 && (
            <div className="import-failed">
              ❌ {result.failed.length} Datei(en) konnten nicht importiert werden
            </div>
          )}
        </div>
      )}

      <div className="form-actions">
        <button
          className="btn-primary"
          onClick={handleImport}
          disabled={fileItems.length === 0 || importing}
        >
          {importing ? "Importiere…" : "Alle importieren"}
        </button>
        {fileItems.length > 0 && (
          <button className="btn-secondary" onClick={handleClear}>
            Auswahl leeren
          </button>
        )}
      </div>
    </section>
  );
}
