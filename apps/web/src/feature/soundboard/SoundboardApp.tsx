import React, { useCallback, useEffect, useState } from "react";
import { Nav } from "./components/layout/Nav";
import { SceneModeControl } from "./components/scene/SceneModeControl";
import { SoundGrid } from "./components/sounds/SoundGrid";
import { SceneGrid } from "./components/scenes/SceneGrid";
import { SceneEditorInline } from "./components/scenes/SceneEditorInline";
import { Settings } from "./components/settings/Settings";
import { useStorage } from "./hooks/useStorage";
import { useAudio } from "./hooks/useAudio";
import type { Scene, Sound, Tab } from "./types";
import { DEFAULT_COLORS } from "./types";
import "./SoundboardApp.css";

export function SoundboardApp() {
  const {
    scenes,
    sounds,
    loading,
    error,
    setError,
    createScene,
    updateScene,
    updateSound,
    importSound,
    importSounds,
    assignSoundToScene,
    removeSoundFromScene,
    setAmbiencePlaylist,
    deleteSound,
    audioUrls,
  } = useStorage();

  const {
    playingOneShotIds,
    currentExploreAmbienceId,
    currentCombatAmbienceId,
    playAmbience,
    stopAmbience,
    playOneShot,
    stopOneShot,
  } = useAudio();

  const [activeTab, setActiveTab] = useState<Tab>("scenes");
  const [userSceneId, setUserSceneId] = useState<string | null>(null);
  const [editingSceneId, setEditingSceneId] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);

  const activeSceneId = userSceneId ?? scenes[0]?.id ?? null;
  const selectedScene = scenes.find((s) => s.id === userSceneId) ?? null;
  const editingScene = scenes.find((s) => s.id === editingSceneId) ?? null;

  useEffect(() => {
    stopAmbience();
    if (activeSceneId && selectedScene) {
      if (selectedScene.mode === "explore") {
        playAmbience(activeSceneId, sounds, (id) => audioUrls.get(id) ?? null, "explore");
      } else if (selectedScene.mode === "combat") {
        playAmbience(activeSceneId, sounds, (id) => audioUrls.get(id) ?? null, "combat");
      }
    }
  }, [activeSceneId, selectedScene?.mode, sounds, playAmbience, stopAmbience, audioUrls]);

  const handleModeChange = useCallback(
    (mode: "off" | "explore" | "combat") => {
      if (!activeSceneId || !selectedScene) return;
      updateScene({ ...selectedScene, id: activeSceneId, mode });
    },
    [activeSceneId, selectedScene, updateScene]
  );

  const handleCreateScene = useCallback(
    (name: string, color: string, category?: string) => {
      createScene(name, color, category);
    },
    [createScene]
  );

  const handleUpdateScene = useCallback(
    (scene: Scene) => {
      updateScene(scene);
    },
    [updateScene]
  );

  const handleImportSound = useCallback(
    async (file: File, name: string, type: "ambience" | "oneshot", ambienceType?: "explore" | "combat") => {
      try {
        const sound = await importSound(file, name, type, ambienceType);
        setImportSuccess(`Sound "${sound.name}" importiert`);
        setTimeout(() => setImportSuccess(null), 4000);
      } catch (err) {
        setError("Sound-Import fehlgeschlagen: " + (err as Error).message);
      }
    },
    [importSound, setError]
  );

  const handleImportSounds = useCallback(
    async (
      items: Array<{ file: File; name: string }>,
      type: "ambience" | "oneshot"
    ) => {
      try {
        const result = await importSounds(items, type);
        const { imported, failed } = result;
        if (imported.length > 0) {
          setImportSuccess(`${imported.length} Sound(e) importiert`);
          setTimeout(() => setImportSuccess(null), 4000);
        }
        if (failed.length > 0) {
          setError(
            `${failed.length} von ${items.length} Datei(en) konnten nicht importiert werden.`
          );
        }
        return result;
      } catch (err) {
        setError("Bulk-Import fehlgeschlagen: " + (err as Error).message);
        throw err;
      }
    },
    [importSounds, setError, setImportSuccess]
  );

  const handleEditCurrentScene = useCallback(() => {
    if (selectedScene) {
      setEditingSceneId((prev) => (prev === selectedScene.id ? null : selectedScene.id));
    }
  }, [selectedScene]);

  const handleRenameCategory = useCallback(
    (oldCategory: string, newCategory: string) => {
      if (!selectedScene) return;
      sounds
        .filter(
          (s) =>
            s.sceneIds?.includes(selectedScene.id) &&
            (s.category || "Allgemein") === oldCategory
        )
        .forEach((s) => {
          updateSound({ ...s, category: newCategory });
        });
      const cats = selectedScene.oneShotCategories ?? [];
      const updated = cats.map((c) => (c === oldCategory ? newCategory : c));
      if (!updated.includes(newCategory)) updated.push(newCategory);
      updateScene({ ...selectedScene, oneShotCategories: updated });
    },
    [selectedScene, sounds, updateSound, updateScene]
  );

  const handleDeleteCategory = useCallback(
    (category: string) => {
      if (!selectedScene) return;
      sounds
        .filter(
          (s) =>
            s.sceneIds?.includes(selectedScene.id) &&
            (s.category || "Allgemein") === category
        )
        .forEach((s) => {
          updateSound({ ...s, category: "Allgemein" });
        });
      const cats = (selectedScene.oneShotCategories ?? []).filter(
        (c) => c !== category
      );
      updateScene({ ...selectedScene, oneShotCategories: cats });
    },
    [selectedScene, sounds, updateSound, updateScene]
  );

  const handleAddCategory = useCallback(
    (categoryName: string) => {
      if (!selectedScene) return;
      const cats = selectedScene.oneShotCategories ?? [];
      if (cats.includes(categoryName)) return;
      updateScene({ ...selectedScene, oneShotCategories: [...cats, categoryName] });
    },
    [selectedScene, updateScene]
  );

  const handleSetAmbiencePlaylist = useCallback(
    (soundId: string, ambienceType: "explore" | "combat") => {
      if (!selectedScene) return;
      setAmbiencePlaylist(soundId, selectedScene.id, ambienceType);
    },
    [selectedScene, setAmbiencePlaylist]
  );

  const handleDropSoundToCategory = useCallback(
    (soundId: string, category: string) => {
      if (!selectedScene) return;
      const sound = sounds.find((s) => s.id === soundId);
      if (!sound || sound.type !== "oneshot") return;
      const sceneIds = sound.sceneIds?.includes(selectedScene.id)
        ? sound.sceneIds
        : [...(sound.sceneIds ?? []), selectedScene.id];
      updateSound({ ...sound, sceneIds, category });
    },
    [selectedScene, sounds, updateSound]
  );

  const handleDropSoundToPlaylist = useCallback(
    (soundId: string, ambienceType: "explore" | "combat") => {
      if (!selectedScene) return;
      const sound = sounds.find((s) => s.id === soundId);
      if (!sound || sound.type !== "ambience") return;
      const sceneIds = sound.sceneIds?.includes(selectedScene.id)
        ? sound.sceneIds
        : [...(sound.sceneIds ?? []), selectedScene.id];
      const sceneAmbienceTypes = {
        ...(sound.sceneAmbienceTypes ?? {}),
        [selectedScene.id]: ambienceType,
      };
      updateSound({ ...sound, sceneIds, sceneAmbienceTypes });
    },
    [selectedScene, sounds, updateSound]
  );

  const handleDropSoundToUnassigned = useCallback(
    (soundId: string) => {
      if (!selectedScene) return;
      removeSoundFromScene(soundId, selectedScene.id);
    },
    [selectedScene, removeSoundFromScene]
  );

  const handleUpdateSound = useCallback(
    (sound: Sound) => {
      updateSound(sound);
    },
    [updateSound]
  );

  const handleDeleteSound = useCallback(
    (soundId: string) => {
      deleteSound(soundId);
    },
    [deleteSound]
  );

  const handlePlay = useCallback(
    (sound: Sound) => {
      const url = audioUrls.get(sound.id);
      if (!url) return;
      playOneShot(sound, url);
    },
    [audioUrls, playOneShot]
  );

  const handleStop = useCallback(
    (id: string) => {
      stopOneShot(id);
    },
    [stopOneShot]
  );

  const handleSelectScene = useCallback((sceneId: string) => {
    setUserSceneId(sceneId);
    setEditingSceneId(null);
    setActiveTab("soundboard");
  }, []);

  const handleCreateSceneClick = useCallback(() => {
    const name = prompt("Name der neuen Szene:");
    if (!name?.trim()) return;
    const color = DEFAULT_COLORS[scenes.length % DEFAULT_COLORS.length];
    handleCreateScene(name.trim(), color);
  }, [scenes.length, handleCreateScene]);

  if (loading) {
    return (
      <div className="soundboard-app loading">
        <div className="loader">Lädt…</div>
      </div>
    );
  }

  return (
    <div className="soundboard-app">
      <header className="app-header">
        <div className="app-title">🎲 Soundboard</div>
        <div className="app-header-center">
          {selectedScene && (
            <span className="current-scene" style={{ color: selectedScene.color }}>
              {selectedScene.name}
            </span>
          )}
        </div>
        <div className="app-header-actions">
          {selectedScene && (
            <button
              className={`icon-btn edit ${editingScene?.id === selectedScene.id ? "active" : ""}`}
              onClick={handleEditCurrentScene}
              title={editingScene?.id === selectedScene.id ? "Bearbeiten beenden" : "Szene bearbeiten"}
              aria-label={editingScene?.id === selectedScene.id ? "Bearbeiten beenden" : "Szene bearbeiten"}
            >
              ✎
            </button>
          )}
        </div>
        {error && (
          <div className="app-error" onClick={() => setError(null)} role="alert">
            {error}
          </div>
        )}
        {importSuccess && (
          <div className="app-success" onClick={() => setImportSuccess(null)} role="status">
            {importSuccess}
          </div>
        )}
      </header>

      {selectedScene && <SceneModeControl scene={selectedScene} onModeChange={handleModeChange} />}

      <Nav activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="app-main">
        {activeTab === "scenes" && (
          <SceneGrid
            scenes={scenes}
            selectedSceneId={userSceneId}
            onSelectScene={handleSelectScene}
            onCreateScene={handleCreateSceneClick}
          />
        )}

        {activeTab === "soundboard" && (
          <>
            {selectedScene ? (
              editingScene ? (
                <SceneEditorInline
                  scene={editingScene}
                  sounds={sounds}
                  onClose={() => setEditingSceneId(null)}
                  onSave={handleUpdateScene}
                  onAssignSound={(soundId) => assignSoundToScene(soundId, editingScene.id)}
                  onRemoveSound={(soundId) => removeSoundFromScene(soundId, editingScene.id)}
                  onRenameCategory={handleRenameCategory}
                  onDeleteCategory={handleDeleteCategory}
                  onAddCategory={handleAddCategory}
                  onUpdateSound={handleUpdateSound}
                  onDeleteSound={handleDeleteSound}
                  onSetAmbiencePlaylist={handleSetAmbiencePlaylist}
                  onDropSoundToCategory={handleDropSoundToCategory}
                  onDropSoundToPlaylist={handleDropSoundToPlaylist}
                  onDropSoundToUnassigned={handleDropSoundToUnassigned}
                />
              ) : (
                <SoundGrid
                  sounds={sounds}
                  activeSceneId={activeSceneId}
                  audioUrls={audioUrls}
                  playingIds={playingOneShotIds}
                  currentExploreAmbienceId={currentExploreAmbienceId}
                  currentCombatAmbienceId={currentCombatAmbienceId}
                  onPlay={handlePlay}
                  onStop={handleStop}
                />
              )
            ) : (
              <div className="empty-state">
                <div className="empty-icon">🎭</div>
                <h2 className="empty-title">Keine Szene ausgewählt</h2>
                <p className="empty-desc">
                  Wähle im Tab "Szenenauswahl" eine Szene aus oder erstelle eine neue.
                </p>
              </div>
            )}
          </>
        )}

        {activeTab === "import" && (
          <Settings
            onImportSound={handleImportSound}
            onImportSounds={handleImportSounds}
            onCreateScene={handleCreateScene}
            scenes={scenes}
          />
        )}
      </main>
    </div>
  );
}
