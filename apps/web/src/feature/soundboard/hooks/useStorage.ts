import { useCallback, useEffect, useMemo, useState } from "react";
import type { Scene, Sound, BlobEntry, SoundType, AmbienceType } from "../types";
import { StorageService } from "../db/storage";

// File System Access API types
interface FileSystemFileHandle extends FileSystemHandle {
  getFile(): Promise<File>;
  createWritable(): Promise<FileSystemWritableFileStream>;
}

interface FileSystemWritableFileStream extends WritableStream {
  write(data: Blob | string | ArrayBuffer | ArrayBufferView): Promise<void>;
  close(): Promise<void>;
}

interface WindowWithFileSystem extends Window {
  showSaveFilePicker?: (options?: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<FileSystemFileHandle>;
  showOpenFilePicker?: (options?: {
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
    multiple?: boolean;
  }) => Promise<FileSystemFileHandle[]>;
}

const isFileSystemSupported = (): boolean => {
  if (typeof window === "undefined") return false;
  return (
    "showSaveFilePicker" in window &&
    "showOpenFilePicker" in window
  );
};

export function useStorage() {
  const [scenes, setScenes] = useState<Scene[]>([]);
  const [sounds, setSounds] = useState<Sound[]>([]);
  const [blobs, setBlobs] = useState<BlobEntry[]>([]);
  const [audioUrls, setAudioUrls] = useState<Map<string, string>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const service = useMemo(() => new StorageService(), []);

  useEffect(() => {
    let cancelled = false;

    service
      .load()
      .then(({ scenes: loadedScenes, sounds: loadedSounds, blobs: loadedBlobs }) => {
        if (cancelled) return;
        setScenes(loadedScenes);
        setSounds(loadedSounds);
        setBlobs(loadedBlobs);
        const nextUrls = new Map<string, string>();
        loadedBlobs.forEach((entry) => {
          const blob = new Blob([entry.buffer], { type: entry.mimeType });
          const url = URL.createObjectURL(blob);
          nextUrls.set(entry.id, url);
        });
        setAudioUrls(nextUrls);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError("Daten konnten nicht geladen werden: " + (err as Error).message);
        setLoading(false);
      });

    return () => {
      cancelled = true;
      audioUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [service]);

  const registerUrl = useCallback((id: string, url: string) => {
    setAudioUrls((prev) => {
      const prevUrl = prev.get(id);
      if (prevUrl) URL.revokeObjectURL(prevUrl);
      const next = new Map(prev);
      next.set(id, url);
      return next;
    });
  }, []);

  const revokeUrl = useCallback((id: string) => {
    setAudioUrls((prev) => {
      const url = prev.get(id);
      if (url) {
        URL.revokeObjectURL(url);
        const next = new Map(prev);
        next.delete(id);
        return next;
      }
      return prev;
    });
  }, []);

  const getUrl = useCallback((id: string): string | null => {
    return audioUrls.get(id) ?? null;
  }, [audioUrls]);

  const createScene = useCallback(
    (name: string, color: string, category?: string) => {
      service
        .createScene(name, color, category)
        .then((scene) => {
          setScenes((prev) => [...prev, scene]);
        })
        .catch((err) => {
          setError("Szene konnte nicht erstellt werden: " + (err as Error).message);
        });
    },
    [service]
  );

  const updateScene = useCallback(
    (scene: Scene) => {
      service
        .updateScene(scene)
        .then(() => {
          setScenes((prev) => prev.map((s) => (s.id === scene.id ? scene : s)));
        })
        .catch((err) => {
          setError("Szene konnte nicht gespeichert werden: " + (err as Error).message);
        });
    },
    [service]
  );

  const deleteScene = useCallback(
    (id: string) => {
      service
        .deleteScene(id)
        .then(() => {
          setScenes((prev) => prev.filter((s) => s.id !== id));
          setSounds((prev) => prev.filter((s) => !s.sceneIds.includes(id)));
          revokeUrl(id);
        })
        .catch((err) => {
          setError("Szene konnte nicht gelöscht werden: " + (err as Error).message);
        });
    },
    [service, revokeUrl]
  );

  const importSound = useCallback(
    async (file: File, name: string, type: SoundType, ambienceType?: AmbienceType) => {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const sound: Sound = {
          id: crypto.randomUUID(),
          name: name || file.name.replace(/\.[^/.]+$/, ""),
          sceneIds: [],
          fileName: file.name,
          mimeType: file.type,
          type,
          ambienceType: type === "ambience" ? (ambienceType ?? "explore") : undefined,
          volume: 1,
          loop: type === "ambience",
          createdAt: Date.now(),
        };

        const blob = new Blob([arrayBuffer], { type: file.type });
        const url = URL.createObjectURL(blob);

        await service.importSound(sound, arrayBuffer.slice(0));

        setAudioUrls((prev) => {
          const next = new Map(prev);
          next.set(sound.id, url);
          return next;
        });

        setSounds((prev) => {
          const next = [...prev, sound];
          return next;
        });

        setBlobs((prev) => [
          ...prev,
          { id: sound.id, buffer: arrayBuffer, mimeType: file.type },
        ]);

        return sound;
      } catch (err) {
        console.error("[useStorage] importSound failed:", err);
        throw err;
      }
    },
    [service]
  );

  const importSounds = useCallback(
    async (
      items: Array<{ file: File; name: string }>,
      type: SoundType = "oneshot",
      ambienceType?: AmbienceType
    ): Promise<{
      imported: Sound[];
      failed: Array<{ file: File; message: string }>;
    }> => {
      const imported: Sound[] = [];
      const failed: Array<{ file: File; message: string }> = [];

      for (const { file, name } of items) {
        try {
          const sound = await importSound(file, name, type, ambienceType);
          imported.push(sound);
        } catch (err) {
          failed.push({
            file,
            message: (err as Error).message,
          });
        }
      }

      return { imported, failed };
    },
    [importSound]
  );

  const updateSound = useCallback(
    (sound: Sound) => {
      service
        .updateSound(sound)
        .then(() => {
          setSounds((prev) => prev.map((s) => (s.id === sound.id ? sound : s)));
        })
        .catch((err) => {
          setError("Sound konnte nicht gespeichert werden: " + (err as Error).message);
        });
    },
    [service]
  );

  const deleteSound = useCallback(
    (id: string) => {
      service
        .deleteSound(id)
        .then(() => {
          setSounds((prev) => prev.filter((s) => s.id !== id));
          setBlobs((prev) => prev.filter((b) => b.id !== id));
          revokeUrl(id);
        })
        .catch((err) => {
          setError("Sound konnte nicht gelöscht werden: " + (err as Error).message);
        });
    },
    [service, revokeUrl]
  );

  const assignSoundToScene = useCallback(
    (soundId: string, sceneId: string) => {
      const sound = sounds.find((s) => s.id === soundId);
      if (!sound) return;
      if (sound.sceneIds?.includes(sceneId)) return;
      const newSceneIds = [...(sound.sceneIds ?? []), sceneId];
      const newSceneAmbienceTypes = { ...(sound.sceneAmbienceTypes ?? {}) };
      if (sound.type === "ambience" && !newSceneAmbienceTypes[sceneId]) {
        newSceneAmbienceTypes[sceneId] = sound.ambienceType ?? "explore";
      }
      service
        .updateSound({ ...sound, sceneIds: newSceneIds, sceneAmbienceTypes: newSceneAmbienceTypes })
        .then(() => {
          setSounds((prev) =>
            prev.map((s) =>
              s.id === soundId
                ? { ...s, sceneIds: newSceneIds, sceneAmbienceTypes: newSceneAmbienceTypes }
                : s
            )
          );
        })
        .catch((err) => {
          setError("Zuordnung fehlgeschlagen: " + (err as Error).message);
        });
    },
    [sounds, service]
  );

  const removeSoundFromScene = useCallback(
    (soundId: string, sceneId: string) => {
      const sound = sounds.find((s) => s.id === soundId);
      if (!sound) return;
      const newSceneIds = (sound.sceneIds ?? []).filter((id) => id !== sceneId);
      const newSceneAmbienceTypes = { ...(sound.sceneAmbienceTypes ?? {}) };
      delete newSceneAmbienceTypes[sceneId];
      service
        .updateSound({ ...sound, sceneIds: newSceneIds, sceneAmbienceTypes: newSceneAmbienceTypes })
        .then(() => {
          setSounds((prev) =>
            prev.map((s) =>
              s.id === soundId
                ? { ...s, sceneIds: newSceneIds, sceneAmbienceTypes: newSceneAmbienceTypes }
                : s
            )
          );
        })
        .catch((err) => {
          setError("Entfernung fehlgeschlagen: " + (err as Error).message);
        });
    },
    [sounds, service]
  );

  const setAmbiencePlaylist = useCallback(
    (soundId: string, sceneId: string, ambienceType: AmbienceType) => {
      const sound = sounds.find((s) => s.id === soundId);
      if (!sound) return;
      const newSceneAmbienceTypes = {
        ...(sound.sceneAmbienceTypes ?? {}),
        [sceneId]: ambienceType,
      };
      service
        .updateSound({ ...sound, sceneAmbienceTypes: newSceneAmbienceTypes })
        .then(() => {
          setSounds((prev) =>
            prev.map((s) => (s.id === soundId ? { ...s, sceneAmbienceTypes: newSceneAmbienceTypes } : s))
          );
        })
        .catch((err) => {
          setError("Playlist konnte nicht geändert werden: " + (err as Error).message);
        });
    },
    [sounds, service]
  );

  const exportDatabase = useCallback(async (): Promise<void> => {
    const data = await service.exportAll();
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const name = `soundboard-export-${new Date().toISOString().slice(0, 10)}.json`;

    if (isFileSystemSupported()) {
      try {
        const handle = await (window as any).showSaveFilePicker({
          suggestedName: name,
          types: [
            {
              description: "Soundboard Datenbank",
              accept: { "application/json": [".json"] },
            },
          ],
        });
        const writable = await handle.createWritable();
        await writable.write(blob);
        await writable.close();
        return;
      } catch (err) {
        if ((err as DOMException).name !== "AbortError") {
          throw err;
        }
        return;
      }
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [service]);

  const importDatabase = useCallback(
    async (file: File): Promise<void> => {
      const text = await file.text();
      const data = JSON.parse(text);
      await service.importAll(data);

      const loaded = await service.load();
      setScenes(loaded.scenes);
      setSounds(loaded.sounds);
      setBlobs(loaded.blobs);
      const nextUrls = new Map<string, string>();
      loaded.blobs.forEach((entry) => {
        const blob = new Blob([entry.buffer], { type: entry.mimeType });
        const url = URL.createObjectURL(blob);
        nextUrls.set(entry.id, url);
      });
      setAudioUrls(nextUrls);
    },
    [service]
  );

  const pickAndImportDatabase = useCallback(async (): Promise<void> => {
    if (isFileSystemSupported()) {
      try {
        const handles = await (window as any).showOpenFilePicker({
          types: [
            {
              description: "Soundboard Datenbank",
              accept: { "application/json": [".json"] },
            },
          ],
          multiple: false,
        });
        const file = await handles[0].getFile();
        await importDatabase(file);
        return;
      } catch (err) {
        if ((err as DOMException).name !== "AbortError") {
          throw err;
        }
        return;
      }
    }

    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const target = e.target as HTMLInputElement;
      const file = target.files?.[0];
      if (file) await importDatabase(file);
    };
    input.click();
  }, [importDatabase]);

  return {
    scenes,
    sounds,
    blobs,
    audioUrls,
    loading,
    error,
    setError,
    registerUrl,
    revokeUrl,
    getUrl,
    createScene,
    updateScene,
    deleteScene,
    importSound,
    updateSound,
    deleteSound,
    assignSoundToScene,
    removeSoundFromScene,
    setAmbiencePlaylist,
    exportDatabase,
    importDatabase,
    importSounds,
    pickAndImportDatabase,
  };
}