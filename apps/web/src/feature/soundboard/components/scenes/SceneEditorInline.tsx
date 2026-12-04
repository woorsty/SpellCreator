import React, { useCallback, useState } from "react";
import type { Scene, Sound } from "../../types";
import { DEFAULT_COLORS } from "../../types";

interface SceneEditorInlineProps {
  scene: Scene;
  sounds: Sound[];
  onClose: () => void;
  onSave: (scene: Scene) => void;
  onAssignSound: (soundId: string) => void;
  onRemoveSound: (soundId: string) => void;
  onRenameCategory: (oldCategory: string, newCategory: string) => void;
  onDeleteCategory: (category: string) => void;
  onAddCategory: (categoryName: string) => void;
  onUpdateSound: (sound: Sound) => void;
  onDeleteSound: (soundId: string) => void;
  onSetAmbiencePlaylist: (soundId: string, ambienceType: "explore" | "combat") => void;
  onDropSoundToCategory: (soundId: string, category: string) => void;
  onDropSoundToPlaylist: (soundId: string, ambienceType: "explore" | "combat") => void;
  onDropSoundToUnassigned: (soundId: string) => void;
}

export function SceneEditorInline({
  scene,
  sounds,
  onClose,
  onSave,
  onAssignSound,
  onRemoveSound,
  onRenameCategory,
  onDeleteCategory,
  onAddCategory,
  onUpdateSound,
  onDeleteSound,
  onSetAmbiencePlaylist,
  onDropSoundToCategory,
  onDropSoundToPlaylist,
  onDropSoundToUnassigned,
}: SceneEditorInlineProps) {
  const sceneSounds = sounds.filter((s) => s.sceneIds?.includes(scene.id));
  const unassignedSounds = sounds.filter((s) => !s.sceneIds || s.sceneIds.length === 0);
  const [name, setName] = useState(scene.name);
  const [color, setColor] = useState(scene.color);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState("");
  const [newCategoryName, setNewCategoryName] = useState("");
  const [dragOverCategory, setDragOverCategory] = useState<string | null>(null);
  const [dragOverPlaylist, setDragOverPlaylist] = useState<"explore" | "combat" | null>(null);
  const [dragOverUnassigned, setDragOverUnassigned] = useState(false);

  const categories = scene.oneShotCategories ?? [];

  const save = useCallback(() => {
    onSave({ ...scene, name, color });
  }, [scene, name, color, onSave]);

  const handleDragStart = useCallback(
    (e: React.DragEvent, soundId: string) => {
      e.dataTransfer.setData("soundId", soundId);
      e.dataTransfer.effectAllowed = "move";
    },
    []
  );

  const handleDragOver = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
    },
    []
  );

  const handleDropToCategory = useCallback(
    (category: string) => (e: React.DragEvent) => {
      e.preventDefault();
      const soundId = e.dataTransfer.getData("soundId");
      if (soundId) onDropSoundToCategory(soundId, category);
      setDragOverCategory(null);
    },
    [onDropSoundToCategory]
  );

  const handleDropToPlaylist = useCallback(
    (ambienceType: "explore" | "combat") => (e: React.DragEvent) => {
      e.preventDefault();
      const soundId = e.dataTransfer.getData("soundId");
      if (soundId) onDropSoundToPlaylist(soundId, ambienceType);
      setDragOverPlaylist(null);
    },
    [onDropSoundToPlaylist]
  );

  const handleDropToUnassigned = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const soundId = e.dataTransfer.getData("soundId");
      if (soundId) onDropSoundToUnassigned(soundId);
      setDragOverUnassigned(false);
    },
    [onDropSoundToUnassigned]
  );

  const handleDragEnterCategory = useCallback(
    (category: string) => () => setDragOverCategory(category),
    []
  );
  const handleDragLeaveCategory = useCallback(() => setDragOverCategory(null), []);
  const handleDragEnterPlaylist = useCallback(
    (type: "explore" | "combat") => () => setDragOverPlaylist(type),
    []
  );
  const handleDragLeavePlaylist = useCallback(() => setDragOverPlaylist(null), []);
  const handleDragEnterUnassigned = useCallback(() => setDragOverUnassigned(true), []);
  const handleDragLeaveUnassigned = useCallback(() => setDragOverUnassigned(false), []);

  const startEditCategory = (cat: string) => {
    setEditingCategory(cat);
    setEditCategoryName(cat);
  };
  const saveEditCategory = () => {
    if (editingCategory && editCategoryName.trim() && editCategoryName !== editingCategory) {
      onRenameCategory(editingCategory, editCategoryName.trim());
    }
    setEditingCategory(null);
  };
  const cancelEditCategory = () => {
    setEditingCategory(null);
  };

  return (
    <section className="panel scene-editor-inline">
      <div className="editor-header">
        <h2>Szene bearbeiten</h2>
        <button className="btn-secondary" onClick={onClose}>
          Schließen
        </button>
      </div>

      <div className="form-group">
        <label className="form-label">Name</label>
        <input
          className="text-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="form-group">
        <label className="form-label">Farbe</label>
        <div className="color-picker">
          {DEFAULT_COLORS.map((c) => (
            <button
              key={c}
              className={`color-swatch ${c === color ? "active" : ""}`}
              style={{ backgroundColor: c }}
              onClick={() => setColor(c)}
              title={c}
              aria-label={c}
            />
          ))}
        </div>
      </div>

      <button className="btn-primary" onClick={save}>
        Änderungen speichern
      </button>

      {/* Ambience Playlists */}
      <h3 className="section-title">Ambience-Playlists</h3>
      <div className="playlist-section">
        <div
          className={`playlist-dropzone explore ${dragOverPlaylist === "explore" ? "drag-over" : ""}`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnterPlaylist("explore")}
          onDragLeave={handleDragLeavePlaylist}
          onDrop={handleDropToPlaylist("explore")}
        >
          <h4>Erkunden-Playlist</h4>
          {sceneSounds
            .filter((s) => s.type === "ambience")
            .map((s) => (
              <div
                key={s.id}
                className="playlist-item"
                draggable
                onDragStart={(e) => handleDragStart(e, s.id)}
              >
                <span>{s.name}</span>
                <button
                  className="icon-btn remove"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDropSoundToPlaylist(s.id, "explore");
                  }}
                  title="Aus Playlist entfernen"
                >
                  ⊖
                </button>
              </div>
            ))}
        </div>
        <div
          className={`playlist-dropzone combat ${dragOverPlaylist === "combat" ? "drag-over" : ""}`}
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnterPlaylist("combat")}
          onDragLeave={handleDragLeavePlaylist}
          onDrop={handleDropToPlaylist("combat")}
        >
          <h4>Kampf-Playlist</h4>
          {sceneSounds
            .filter((s) => s.type === "ambience")
            .map((s) => (
              <div
                key={s.id}
                className="playlist-item"
                draggable
                onDragStart={(e) => handleDragStart(e, s.id)}
              >
                <span>{s.name}</span>
                <button
                  className="icon-btn remove"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDropSoundToPlaylist(s.id, "combat");
                  }}
                  title="Aus Playlist entfernen"
                >
                  ⊖
                </button>
              </div>
            ))}
        </div>
      </div>

      {/* One-Shot Categories */}
      <h3 className="section-title">One-Shot Kategorien</h3>
      <div className="categories-section">
        {categories.map((cat) => (
          <div
            key={cat}
            className={`category-dropzone ${dragOverCategory === cat ? "drag-over" : ""}`}
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnterCategory(cat)}
            onDragLeave={handleDragLeaveCategory}
            onDrop={handleDropToCategory(cat)}
          >
            <div className="category-header">
              {editingCategory === cat ? (
                <input
                  className="text-input category-edit-input"
                  value={editCategoryName}
                  onChange={(e) => setEditCategoryName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveEditCategory();
                    if (e.key === "Escape") cancelEditCategory();
                  }}
                  onBlur={saveEditCategory}
                  autoFocus
                />
              ) : (
                <span
                  className="category-name"
                  onDoubleClick={() => startEditCategory(cat)}
                >
                  {cat}
                </span>
              )}
              <div className="category-actions">
                <button
                  className="icon-btn"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    startEditCategory(cat);
                  }}
                  title="Umbenennen"
                >
                  ✎
                </button>
                <button
                  className="icon-btn danger"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (cat !== "Allgemein") onDeleteCategory(cat);
                  }}
                  title="Löschen"
                  disabled={cat === "Allgemein"}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="category-sounds">
              {sceneSounds
                .filter((s) => s.type === "oneshot" && (s.category || "Allgemein") === cat)
                .map((s) => (
                  <div
                    key={s.id}
                    className="sound-item"
                    draggable
                    onDragStart={(e) => handleDragStart(e, s.id)}
                  >
                    <span>{s.name}</span>
                    <div className="sound-item-actions">
                      <button
                        className="icon-btn remove"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDropSoundToCategory(s.id, cat);
                        }}
                        title="Aus Kategorie entfernen"
                      >
                        ⊖
                      </button>
                      <button
                        className="icon-btn remove danger"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          onDeleteSound(s.id);
                        }}
                        title="Löschen"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        ))}
        <div className="category-add">
          <input
            className="text-input"
            placeholder="Neue Kategorie..."
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && newCategoryName.trim()) {
                onAddCategory(newCategoryName.trim());
                setNewCategoryName("");
              }
            }}
          />
          <button
            className="btn-secondary"
            onClick={() => {
              if (newCategoryName.trim()) {
                onAddCategory(newCategoryName.trim());
                setNewCategoryName("");
              }
            }}
            disabled={!newCategoryName.trim()}
          >
            Hinzufügen
          </button>
        </div>
      </div>

      {/* Unassigned Sounds */}
      {unassignedSounds.length > 0 && (
        <>
          <h3 className="section-title">
            Nicht zugeordnete Sounds ({unassignedSounds.length})
          </h3>
          <div
            className={`unassigned-dropzone ${dragOverUnassigned ? "drag-over" : ""}`}
            onDragOver={handleDragOver}
            onDragEnter={handleDragEnterUnassigned}
            onDragLeave={handleDragLeaveUnassigned}
            onDrop={handleDropToUnassigned}
          >
            <ul className="sound-list">
              {unassignedSounds.map((s) => (
                <li key={s.id} className="sound-item">
                  <span className="sound-item-name">{s.name}</span>
                  <span className="sound-item-type">
                    {s.type === "ambience" ? "Ambience" : "One-Shot"}
                  </span>
                  <button
                    className="icon-btn add"
                    onClick={(e) => {
                      e.preventDefault();
                      onAssignSound(s.id);
                    }}
                    title="Zu dieser Szene hinzufügen"
                  >
                    ⊕
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}