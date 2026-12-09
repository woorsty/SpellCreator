import React, { useState, useMemo } from "react";
import type { Scene, Sound, AmbienceType } from "../../types";
import { getAmbienceTypeForScene } from "../../types";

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
  onSetAmbiencePlaylist: (soundId: string, ambienceType: AmbienceType) => void;
  onDropSoundToCategory: (soundId: string, category: string) => void;
  onDropSoundToPlaylist: (soundId: string, ambienceType: AmbienceType) => void;
  onDropSoundToUnassigned: (soundId: string) => void;
}

const DRAG_MIME = "application/x-bagbard-sound";

function getTypeIcon(type: Sound["type"], ambienceType?: AmbienceType) {
  if (type === "ambience") {
    return ambienceType === "combat" ? "⚔️" : "🌿";
  }
  return "▶";
}

function getTypeLabel(type: Sound["type"], ambienceType?: AmbienceType) {
  if (type === "ambience") {
    return ambienceType === "combat" ? "Ambience (Kampf)" : "Ambience (Erkunden)";
  }
  return "One-Shot";
}

function getTypeClass(type: Sound["type"], ambienceType?: AmbienceType) {
  if (type === "ambience") {
    return ambienceType === "combat" ? "type-combat" : "type-explore";
  }
  return "type-oneshot";
}

function renderAssignedBadge(sceneIds: string[] | undefined) {
  const count = sceneIds?.length ?? 0;
  if (count === 0) {
    return (
      <span className="assign-badge unassigned" title="Noch nie einer Szene zugewiesen">
        ○ nie
      </span>
    );
  }
  return (
    <span className="assign-badge assigned" title={`Bereits ${count} Szene(n) zugewiesen`}>
      ✓ {count}
    </span>
  );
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
  const [name, setName] = useState(scene.name);
  const [color, setColor] = useState(scene.color);
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState("");
  const [editingSoundId, setEditingSoundId] = useState<string | null>(null);
  const [editingSoundName, setEditingSoundName] = useState("");
  const [draggedSoundId, setDraggedSoundId] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  const sceneSounds = useMemo(
    () => sounds.filter((s) => s.sceneIds?.includes(scene.id)),
    [sounds, scene.id]
  );

  const oneShotSceneSounds = useMemo(
    () => sceneSounds.filter((s) => s.type === "oneshot"),
    [sceneSounds]
  );

  const ambienceSceneSounds = useMemo(
    () => sceneSounds.filter((s) => s.type === "ambience"),
    [sceneSounds]
  );

  const oneShotCategories = useMemo(() => {
    const cats = new Set<string>(scene.oneShotCategories ?? []);
    oneShotSceneSounds.forEach((s) => cats.add(s.category || "Allgemein"));
    return Array.from(cats).sort();
  }, [scene.oneShotCategories, oneShotSceneSounds]);

  const exploreAmbience = useMemo(
    () => ambienceSceneSounds.filter((s) => getAmbienceTypeForScene(s, scene.id) === "explore"),
    [ambienceSceneSounds, scene.id]
  );
  const combatAmbience = useMemo(
    () => ambienceSceneSounds.filter((s) => getAmbienceTypeForScene(s, scene.id) === "combat"),
    [ambienceSceneSounds, scene.id]
  );

  const addableSounds = useMemo(
    () => sounds.filter((s) => !s.sceneIds?.includes(scene.id)),
    [sounds, scene.id]
  );
  const addableOneShots = useMemo(
    () => addableSounds.filter((s) => s.type === "oneshot"),
    [addableSounds]
  );
  const addableAmbience = useMemo(
    () => addableSounds.filter((s) => s.type === "ambience"),
    [addableSounds]
  );

  const addableOneShotCategories = useMemo(() => {
    const cats = new Set<string>();
    addableOneShots.forEach((s) => cats.add(s.category || "Allgemein"));
    return Array.from(cats).sort();
  }, [addableOneShots]);

  const getOneShotsByCategory = (category: string) => {
    const cat = category || "Allgemein";
    return oneShotSceneSounds.filter((s) => (s.category || "Allgemein") === cat);
  };

  const getAddableOneShotsByCategory = (category: string) => {
    const cat = category || "Allgemein";
    return addableOneShots.filter((s) => (s.category || "Allgemein") === cat);
  };

  const handleSaveScene = () => {
    onSave({ ...scene, name, color });
    onClose();
  };

  const handleStartRenameCategory = (cat: string) => {
    setEditingCategory(cat);
    setNewCategoryName(cat);
  };

  const handleSaveCategoryRename = (oldCat: string) => {
    if (newCategoryName.trim() && newCategoryName !== oldCat) {
      onRenameCategory(oldCat, newCategoryName.trim());
    }
    setEditingCategory(null);
    setNewCategoryName("");
  };

  const handleDeleteCategory = (cat: string) => {
    if (confirm(`Kategorie "${cat}" löschen? Sounds werden in "Allgemein" verschoben.`)) {
      onDeleteCategory(cat);
    }
  };

  const handleAddCategory = () => {
    const cat = newCategoryInput.trim();
    if (!cat) return;
    onAddCategory(cat);
    setNewCategoryInput("");
    setAddingCategory(false);
  };

  const startEditSound = (sound: Sound) => {
    setEditingSoundId(sound.id);
    setEditingSoundName(sound.name);
  };

  const saveEditSound = (sound: Sound) => {
    if (editingSoundName.trim() && editingSoundName !== sound.name) {
      onUpdateSound({ ...sound, name: editingSoundName.trim() });
    }
    setEditingSoundId(null);
    setEditingSoundName("");
  };

  const cancelEditSound = () => {
    setEditingSoundId(null);
    setEditingSoundName("");
  };

  const handleKeyDown = (e: React.KeyboardEvent, sound: Sound) => {
    if (e.key === "Enter") saveEditSound(sound);
    if (e.key === "Escape") cancelEditSound();
  };

  // ===== Drag & Drop handlers =====
  const handleDragStart = (e: React.DragEvent, sound: Sound) => {
    e.dataTransfer.setData(DRAG_MIME, sound.id);
    e.dataTransfer.setData("text/plain", sound.id);
    e.dataTransfer.effectAllowed = "move";
    setDraggedSoundId(sound.id);
  };

  const handleDragEnd = () => {
    setDraggedSoundId(null);
    setDragOverZone(null);
  };

  const readDraggedId = (e: React.DragEvent): string | null => {
    return e.dataTransfer.getData(DRAG_MIME) || e.dataTransfer.getData("text/plain") || draggedSoundId;
  };

  const makeDropZoneProps = (zoneId: string, onDrop: (soundId: string) => void) => ({
    onDragOver: (e: React.DragEvent) => {
      if (!draggedSoundId) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (dragOverZone !== zoneId) setDragOverZone(zoneId);
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
        setDragOverZone((z) => (z === zoneId ? null : z));
      }
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      const id = readDraggedId(e);
      setDragOverZone(null);
      setDraggedSoundId(null);
      if (id) onDrop(id);
    },
  });

  const COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#8b5cf6", "#06b6d4", "#84cc16"];

  const renderSoundEditInput = (sound: Sound) => (
    <input
      className="sound-edit-input"
      value={editingSoundName}
      onChange={(e) => setEditingSoundName(e.target.value)}
      onKeyDown={(e) => handleKeyDown(e, sound)}
      onBlur={() => saveEditSound(sound)}
      autoFocus
    />
  );

  const renderStandardActions = (sound: Sound) => (
    <>
      <button
        className="icon-btn edit"
        onClick={() => startEditSound(sound)}
        title="Bearbeiten"
        aria-label="Bearbeiten"
      >
        ✎
      </button>
      <button
        className="icon-btn danger"
        onClick={(e) => { e.preventDefault(); onDeleteSound(sound.id); }}
        title="Löschen"
        aria-label="Löschen"
      >
        🗑
      </button>
    </>
  );

  const renderEditActions = (sound: Sound) => (
    <>
      <button className="icon-btn save" onClick={() => saveEditSound(sound)} title="Speichern" aria-label="Speichern">
        ✓
      </button>
      <button className="icon-btn cancel" onClick={cancelEditSound} title="Abbrechen" aria-label="Abbrechen">
        ✕
      </button>
    </>
  );

  const renderRemoveButton = (sound: Sound) => (
    <button
      className="icon-btn remove"
      onClick={(e) => { e.preventDefault(); onRemoveSound(sound.id); }}
      title="Aus Szene entfernen"
      aria-label="Aus Szene entfernen"
    >
      ⊖
    </button>
  );

  return (
    <div className="scene-editor-inline">
      <div className="scene-editor-header">
        <div className="scene-editor-info">
          <input
            className="scene-editor-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSaveScene()}
            autoFocus
            placeholder="Szenenname"
          />
          <div className="scene-editor-color" aria-label="Szenenfarbe">
            {COLORS.map((c) => (
              <button
                key={c}
                className={`color-swatch ${c === color ? "active" : ""}`}
                style={{ backgroundColor: c }}
                onClick={() => setColor(c)}
                title={c}
                aria-pressed={c === color}
              />
            ))}
          </div>
        </div>
        <div className="scene-editor-actions">
          <button className="btn-ghost" onClick={onClose}>
            Abbrechen
          </button>
          <button className="btn-primary" onClick={handleSaveScene} disabled={!name.trim()}>
            Speichern
          </button>
        </div>
      </div>

      <div className="scene-editor-body">
        {/* ===== One-Shot Sounds in this scene ===== */}
        <section className="editor-section assigned-section">
          <div className="editor-section-header">
            <h3>One-Shot Sounds ({oneShotSceneSounds.length})</h3>
            <button
              className="btn-ghost btn-small"
              onClick={() => setAddingCategory((v) => !v)}
              title="Neue Kategorie"
            >
              + Kategorie
            </button>
          </div>

          {addingCategory && (
            <div className="add-category-row">
              <input
                className="text-input"
                value={newCategoryInput}
                onChange={(e) => setNewCategoryInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                placeholder="Neue Kategorie, z.B. Schwerter, Zauber"
                autoFocus
              />
              <button className="btn-primary btn-small" onClick={handleAddCategory} disabled={!newCategoryInput.trim()}>
                Hinzufügen
              </button>
              <button className="btn-ghost btn-small" onClick={() => { setAddingCategory(false); setNewCategoryInput(""); }}>
                Abbrechen
              </button>
            </div>
          )}

          {oneShotCategories.length === 0 ? (
            <div className="empty-item">Noch keine One-Shot-Kategorien. Füge oben eine hinzu.</div>
          ) : (
            <div className="category-list">
              {oneShotCategories.map((category) => {
                const soundsInCat = getOneShotsByCategory(category);
                const isEditing = editingCategory === category;
                const isDragOver = dragOverZone === `category:${category}`;
                return (
                  <div
                    key={category}
                    className={`category-group drop-zone ${isDragOver ? "drag-over" : ""}`}
                    {...makeDropZoneProps(`category:${category}`, (id) => onDropSoundToCategory(id, category))}
                  >
                    <div className="category-header">
                      {isEditing ? (
                        <input
                          className="category-name-input"
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          onKeyDown={(e) => e.key === "Enter" && handleSaveCategoryRename(category)}
                          onBlur={() => handleSaveCategoryRename(category)}
                          autoFocus
                        />
                      ) : (
                        <>
                          <span className="category-title" onDoubleClick={() => handleStartRenameCategory(category)}>
                            {category}
                          </span>
                          <span className="category-count">({soundsInCat.length})</span>
                        </>
                      )}
                      <div className="category-actions">
                        {isEditing ? (
                          <>
                            <button className="icon-btn save" onClick={() => handleSaveCategoryRename(category)} title="Speichern" aria-label="Speichern">
                              ✓
                            </button>
                            <button className="icon-btn cancel" onClick={() => { setEditingCategory(null); setNewCategoryName(""); }} title="Abbrechen" aria-label="Abbrechen">
                              ✕
                            </button>
                          </>
                        ) : (
                          <>
                            <button className="icon-btn edit" onClick={() => handleStartRenameCategory(category)} title="Umbenennen" aria-label="Umbenennen">
                              ✎
                            </button>
                            <button className="icon-btn danger" onClick={() => handleDeleteCategory(category)} title="Löschen" aria-label="Löschen">
                              🗑
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {soundsInCat.length === 0 ? (
                      <div className="empty-item-empty-category">Leere Kategorie – Sounds hierher ziehen</div>
                    ) : (
                      <ul className="sound-list-inline">
                        {soundsInCat.map((sound) => (
                          <li
                            key={sound.id}
                            className={`sound-item-inline ${draggedSoundId === sound.id ? "dragging" : ""}`}
                            draggable={editingSoundId !== sound.id}
                            onDragStart={(e) => handleDragStart(e, sound)}
                            onDragEnd={handleDragEnd}
                          >
                            {editingSoundId === sound.id ? (
                              renderSoundEditInput(sound)
                            ) : (
                              <>
                                <span className="sound-item-icon">{getTypeIcon(sound.type)}</span>
                                <span className="sound-item-name">{sound.name}</span>
                                <span className="sound-item-type" data-type={getTypeClass(sound.type)}>{getTypeLabel(sound.type)}</span>
                              </>
                            )}
                            <div className="sound-item-actions-inline">
                              {editingSoundId === sound.id ? renderEditActions(sound) : (
                                <>
                                  {renderRemoveButton(sound)}
                                  {renderStandardActions(sound)}
                                </>
                              )}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* ===== Ambience Sounds in this scene ===== */}
        <section className="editor-section assigned-section">
          <div className="editor-section-header">
            <h3>Ambience Sounds ({ambienceSceneSounds.length})</h3>
          </div>

          {ambienceSceneSounds.length === 0 ? (
            <div className="empty-item">Keine Ambience-Sounds in dieser Szene. Ziehe welche hierher.</div>
          ) : null}
          <div className="ambience-playlists">
            {([
              { key: "explore" as AmbienceType, label: "🌿 Erkunden", list: exploreAmbience },
              { key: "combat" as AmbienceType, label: "⚔️ Kampf", list: combatAmbience },
            ]).map((group) => {
              const zoneId = `playlist:${group.key}`;
              const isDragOver = dragOverZone === zoneId;
              return (
                <div
                  key={group.key}
                  className={`ambience-playlist drop-zone ${isDragOver ? "drag-over" : ""}`}
                  {...makeDropZoneProps(zoneId, (id) => onDropSoundToPlaylist(id, group.key))}
                >
                  <div className="ambience-playlist-header">
                    <span className="ambience-playlist-title">{group.label}</span>
                    <span className="category-count">({group.list.length})</span>
                  </div>
                  {group.list.length === 0 ? (
                    <div className="empty-item-empty-category">Keine Sounds – hierher ziehen</div>
                  ) : (
                    <ul className="sound-list-inline">
                      {group.list.map((sound) => (
                        <li
                          key={sound.id}
                          className={`sound-item-inline ${draggedSoundId === sound.id ? "dragging" : ""}`}
                          draggable={editingSoundId !== sound.id}
                          onDragStart={(e) => handleDragStart(e, sound)}
                          onDragEnd={handleDragEnd}
                        >
                          {editingSoundId === sound.id ? (
                            renderSoundEditInput(sound)
                          ) : (
                            <>
                              <span className="sound-item-icon">{getTypeIcon(sound.type, group.key)}</span>
                              <span className="sound-item-name">{sound.name}</span>
                              <div className="playlist-toggle">
                                <button
                                  className={`playlist-btn ${group.key === "explore" ? "active" : ""}`}
                                  onClick={() => onSetAmbiencePlaylist(sound.id, "explore")}
                                  aria-pressed={group.key === "explore"}
                                  title="Zu Erkunden verschieben"
                                >
                                  🌿
                                </button>
                                <button
                                  className={`playlist-btn ${group.key === "combat" ? "active" : ""}`}
                                  onClick={() => onSetAmbiencePlaylist(sound.id, "combat")}
                                  aria-pressed={group.key === "combat"}
                                  title="Zu Kampf verschieben"
                                >
                                  ⚔️
                                </button>
                              </div>
                            </>
                          )}
                          <div className="sound-item-actions-inline">
                            {editingSoundId === sound.id ? renderEditActions(sound) : (
                              <>
                                {renderRemoveButton(sound)}
                                {renderStandardActions(sound)}
                              </>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ===== Addable sounds (drop here to remove from scene) ===== */}
        <section
          className={`editor-section unassigned-section drop-zone ${dragOverZone === "unassigned" ? "drag-over" : ""}`}
          {...makeDropZoneProps("unassigned", (id) => onDropSoundToUnassigned(id))}
        >
          <div className="editor-section-header">
            <h3>Hinzufügbare Sounds ({addableSounds.length})</h3>
            {draggedSoundId && sceneSounds.some(s => s.id === draggedSoundId) && (
              <span className="drop-hint">Hierher ziehen zum Entfernen aus der Szene</span>
            )}
          </div>

          {addableSounds.length === 0 ? (
            <div className="empty-item">Alle Sounds sind dieser Szene bereits zugeordnet.</div>
          ) : (
            <div className="category-list">
              {addableOneShotCategories.map((category) => {
                const soundsInCat = getAddableOneShotsByCategory(category);
                if (soundsInCat.length === 0) return null;
                return (
                  <div key={category} className="category-group">
                    <div className="category-header">
                      <span className="category-title">{category}</span>
                      <span className="category-count">({soundsInCat.length})</span>
                      <div className="category-actions" style={{ opacity: 0.5 }}>
                        <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>(One-Shot)</span>
                      </div>
                    </div>
                    <ul className="sound-list-inline">
                      {soundsInCat.map((sound) => (
                        <li
                          key={sound.id}
                          className={`sound-item-inline ${draggedSoundId === sound.id ? "dragging" : ""}`}
                          draggable={editingSoundId !== sound.id}
                          onDragStart={(e) => handleDragStart(e, sound)}
                          onDragEnd={handleDragEnd}
                        >
                          <span className="sound-item-icon">{getTypeIcon(sound.type)}</span>
                          <span className="sound-item-name">{sound.name}</span>
                          {renderAssignedBadge(sound.sceneIds)}
                          <span className="sound-item-type" data-type={getTypeClass(sound.type)}>{getTypeLabel(sound.type)}</span>
                          <div className="sound-item-actions-inline">
                            <button
                              className="icon-btn add"
                              onClick={(e) => { e.preventDefault(); onAssignSound(sound.id); }}
                              title="Zur Szene hinzufügen"
                              aria-label="Zur Szene hinzufügen"
                            >
                              ⊕
                            </button>
                            {renderStandardActions(sound)}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}

              {addableAmbience.length > 0 && (
                <div className="category-group">
                  <div className="category-header">
                    <span className="category-title">Ambience</span>
                    <span className="category-count">({addableAmbience.length})</span>
                    <div className="category-actions" style={{ opacity: 0.5 }}>
                      <span style={{ fontSize: "0.7rem", color: "#94a3b8" }}>(Erkunden / Kampf)</span>
                    </div>
                  </div>
                  <ul className="sound-list-inline">
                    {addableAmbience.map((sound) => (
                      <li
                        key={sound.id}
                        className={`sound-item-inline ${draggedSoundId === sound.id ? "dragging" : ""}`}
                        draggable={editingSoundId !== sound.id}
                        onDragStart={(e) => handleDragStart(e, sound)}
                        onDragEnd={handleDragEnd}
                      >
                        <span className="sound-item-icon">{getTypeIcon(sound.type, sound.ambienceType)}</span>
                        <span className="sound-item-name">{sound.name}</span>
                        {renderAssignedBadge(sound.sceneIds)}
                        <span className="sound-item-type" data-type={getTypeClass(sound.type, sound.ambienceType)}>{getTypeLabel(sound.type, sound.ambienceType)}</span>
                        <div className="sound-item-actions-inline">
                          <button
                            className="icon-btn add"
                            onClick={(e) => { e.preventDefault(); onAssignSound(sound.id); }}
                            title="Zur Szene hinzufügen (Standard-Playlist)"
                            aria-label="Zur Szene hinzufügen"
                          >
                            ⊕
                          </button>
                          {renderStandardActions(sound)}
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="ambience-hint-inline">
                    Ziehe Ambience-Sounds direkt auf Erkunden oder Kampf, um die Playlist zu wählen.
                  </p>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
