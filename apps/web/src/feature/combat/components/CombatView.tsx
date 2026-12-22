import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { translate } from "@repo/i18n";
import type {
  CombatState,
  Combatant,
  Condition,
  CharacterSheet,
  ActionEntry,
} from "@repo/domain";
import { useCombatStore } from "../combatStore";
import { useActionEventStore } from "../../eventActions/store/ActionEventStore";
import { findFiringActionEventRules } from "../../eventActions/utils/actionEventMatching";
import type { ActionContext, ActionTargetType } from "../../eventActions/types";
import { ActionButtons } from "./ActionButtons";
import { ActionEventAssignmentDialog } from "../../eventActions/components/ActionEventAssignmentDialog";
import { CombatantCard } from "./CombatantCard";
import { AddCombatantForm } from "./AddCombatantForm";
import { AddCreaturesFromList } from "./AddCreaturesFromList";
import { ApplyConditionDialog } from "./ApplyConditionDialog";

import { Button } from "../../../component/ui/Button";
import { MonsterManager } from "./MonsterManager";
import {
  characterSheetToCombatant,
  characterSheetToCombatantPatch,
} from "../utils/creatureToCombatant";
import { exportEncounter, exportEncounters, exportBundle } from "../utils/export";
import { parseImprovedInitiative } from "../utils/improvedInitiativeImport";
import { FolderGroups } from "./FolderGroups";
import { DamageDialog } from "./DamageDialog";
import { CharacterEditDialog } from "./CharacterEditDialog";
import { Card } from "../../../component/ui/Card";
import { Badge } from "../../../component/ui/Badge";
import { Dialog } from "../../../component/ui/Dialog";
import { Input } from "../../../component/ui/Input";

function attributeModifier(score: number | undefined): string {
  if (score === undefined) return "–";
  const mod = Math.floor((score - 10) / 2);
  return mod >= 0 ? `+${mod}` : String(mod);
}

function signedValue(value: number | undefined): string {
  if (value === undefined) return "–";
  return value >= 0 ? `+${value}` : String(value);
}

function translateLanguage(language: string): string {
  return translate(`language.${language}`);
}

export function CombatView({ combat }: { combat: CombatState }) {
  const {
    nextTurn,
    previousTurn,
    startCombat,
    pauseCombat,
    resumeCombat,
    setInitiative,
    changeHp,
    updateCombatant,

    addCombatant,
    addCombatants,
    removeCombatant,
    fetchCreatures,
    creatures,
    creaturesLoading,
    addMonsterToCombat,
    fetchMonsters,
    monsters,
    monstersLoading,
    deleteMonster,
    encounters,
    fetchEncounters,
    saveEncounter,
    deleteEncounter,
    importBundle,
    error,
    reorderInitiative,
    pendingInitiative,
    submitInitiative,
    cancelInitiative,
  } = useCombatStore();

  const { rules, fireAction } = useActionEventStore();

  const navigate = useNavigate();

  const sorted = [...(combat.combatants ?? [])].sort(
    (a, b) => b.initiative - a.initiative || b.turnOrder - a.turnOrder,
  );
  const active = sorted[combat.currentTurnIndex ?? 0];
  const [selectedId, setSelectedId] = useState<string | undefined>(active?.id);
  const [selectedMonsterName, setSelectedMonsterName] = useState<string | null>(null);
  const [selectedEncounterId, setSelectedEncounterId] = useState<string | null>(null);
  const [actionEventContext, setActionEventContext] = useState<ActionContext | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{
    message: string;
    tone: "success" | "error" | "info";
  } | null>(null);

  React.useEffect(() => {
    if (!actionFeedback) return;
    const timer = window.setTimeout(() => setActionFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [actionFeedback]);

  const [showAddForm, setShowAddForm] = useState(false);
const [showSaveEncounter, setShowSaveEncounter] = useState(false);
const [saveName, setSaveName] = useState("");
const [saveFolder, setSaveFolder] = useState("");
const [savePlayers, setSavePlayers] = useState(false);
  const importInputRef = React.useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showDamage, setShowDamage] = useState(false);
  const [editingCharacter, setEditingCharacter] =
    useState<CharacterSheet | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const [newInitValues, setNewInitValues] = useState<
    Record<string, { initiative: number; hidden: boolean }>
  >({});

  React.useEffect(() => {
    if (pendingInitiative && pendingInitiative.length > 0) {
      const values: Record<string, { initiative: number; hidden: boolean }> = {};
      for (const cid of pendingInitiative) {
        const combatant = combat.combatants.find((c) => c.id === cid);
        const roll = Math.floor(Math.random() * 20) + 1;
        values[cid] = {
          initiative: roll + (combatant?.initiativeBonus ?? 0),
          hidden: !!combatant?.hidden,
        };
      }
      setNewInitValues(values);
    }
  }, [pendingInitiative]);

  const [leftWidth, setLeftWidth] = useState(448);
  const [rightWidth, setRightWidth] = useState(320);

  const startResize = (
    e: React.MouseEvent,
    side: "left" | "right",
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = side === "left" ? leftWidth : rightWidth;
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      if (side === "left") {
        setLeftWidth(Math.min(800, Math.max(300, startWidth + dx)));
      } else {
        setRightWidth(Math.min(600, Math.max(240, startWidth - dx)));
      }
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };
  const [showInitDialog, setShowInitDialog] = useState(false);
  const [initValues, setInitValues] = useState<Record<string, number>>({});

  const openStartDialog = () => {
    const vals: Record<string, number> = {};
    combat.combatants.forEach((c) => {
      const dexMod = Math.floor(((c.dexterity ?? 10) - 10) / 2);
      vals[c.id] =
        Math.floor(Math.random() * 20) +
        1 +
        (c.initiative ?? 0) +
        (c.initiativeModifier ?? 0) +
        dexMod;
    });
    setInitValues(vals);
    setShowInitDialog(true);
  };

  const confirmStart = async () => {
    for (const c of combat.combatants) {
      await setInitiative(c.id, initValues[c.id]);
    }
    setShowInitDialog(false);
    await startCombat();
  };

  const handleCharacterSaved = async (updated: CharacterSheet) => {
    await fetchCreatures();
    const patch = characterSheetToCombatantPatch(updated);
    const affected = combat.combatants.filter(
      (c) => c.type === "player" && c.name === updated.name,
    );
    for (const c of affected) {
      const nextPatch: Partial<Omit<Combatant, "id">> = { ...patch };
      if (typeof nextPatch.maxHp === "number" && c.hp > nextPatch.maxHp) {
        nextPatch.hp = nextPatch.maxHp;
      }
      await updateCombatant(c.id, nextPatch);
    }
  };
  const [leftTab, setLeftTab] = useState<
    "creatures" | "players" | "encounters"
  >("creatures");
  const [showCreaturesList, setShowCreaturesList] = useState(false);
  const [showConditionDialog, setShowConditionDialog] = useState<{
    open: boolean;
    combatantId: string | undefined;
  }>({ open: false, combatantId: undefined });

  const handleAddCombatant = (combatant: Omit<Combatant, "turnOrder">) => {
    addCombatant(combatant);
    setShowAddForm(false);
  };

  const handleAddCreatures = (combatants: Omit<Combatant, "turnOrder">[]) => {
    addCombatants(combatants);
    setShowCreaturesList(false);
  };

  React.useEffect(() => {
    fetchCreatures();
    fetchMonsters();
    fetchEncounters();
  }, [fetchCreatures, fetchMonsters, fetchEncounters]);

  const handleApplyCondition = (combatantId: string) => {
    setShowConditionDialog({ open: true, combatantId });
  };

  const handleActionClick = async (
    action: ActionEntry,
    actionType: ActionTargetType,
  ) => {
    if (!selected) return;
    const context: ActionContext = {
      combatant: selected,
      action,
      actionType,
    };
    setActionFeedback(null);

    try {
      const firing = findFiringActionEventRules(rules, context);
      if (firing.length === 0) {
        setActionEventContext(context);
        return;
      }

      const result = await fireAction(context);
      setActionFeedback({
        message:
          result.fired > 0
            ? `Aktion ausgelöst (${result.fired} Regel/Regeln${
                result.failed > 0 ? `, ${result.failed} Fehler` : ""
              }).`
            : "Keine Regel ausgelöst.",
        tone: result.failed > 0 ? "error" : "success",
      });
    } catch (err) {
      setActionFeedback({
        message: `Aktion konnte nicht ausgeführt werden: ${(err as Error).message}`,
        tone: "error",
      });
    }
  };

  const handleDrop = async (toIndex: number) => {
    const from = dragIndex;
    setDragIndex(null);
    setOverIndex(null);
    if (from === null || from === toIndex) return;
    const ids = sorted.map((c) => c.id);
    const [moved] = ids.splice(from, 1);
    ids.splice(toIndex, 0, moved);
    await reorderInitiative(ids);
  };

  React.useEffect(() => {
    const anyDialogOpen =
      showInitDialog ||
      showAddForm ||
      showConditionDialog.open ||
      showSaveEncounter ||
      showCreaturesList ||
      showDamage ||
      !!editingCharacter ||
      !!pendingInitiative;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Escape") {
        setShowShortcuts(false);
        return;
      }
      if (anyDialogOpen) return;
      if (e.key === "?") {
        setShowShortcuts((v) => !v);
        return;
      }

      switch (e.code) {
        case "ArrowRight":
        case "Space":
          if (combat.status === "active") {
            e.preventDefault();
            void nextTurn();
          }
          break;
        case "ArrowLeft":
          if (combat.status === "active") {
            e.preventDefault();
            void previousTurn();
          }
          break;
        case "Enter":
          if (combat.status === "preparing") openStartDialog();
          break;
        case "KeyP":
          if (combat.status === "active") void pauseCombat();
          else if (combat.status === "paused") void resumeCombat();
          break;
        case "KeyD":
          if (combat.combatants.length > 0) setShowDamage(true);
          break;
        case "Minus":
        case "NumpadSubtract":
          if (active) void changeHp(active.id, e.shiftKey ? -5 : -1);
          break;
        case "Equal":
        case "NumpadAdd":
          if (active) void changeHp(active.id, e.shiftKey ? 5 : 1);
          break;
        case "Delete":
        case "Backspace":
          e.preventDefault();
          if (leftTab === "creatures" && selectedMonsterName) {
            if (window.confirm(`Monster "${selectedMonsterName}" wirklich löschen?`)) {
              void deleteMonster(selectedMonsterName);
              setSelectedMonsterName(null);
            }
          } else if (leftTab === "encounters" && selectedEncounterId) {
            if (window.confirm(`Encounter wirklich löschen?`)) {
              void deleteEncounter(selectedEncounterId);
              setSelectedEncounterId(null);
            }
          } else if (selectedId) {
            const combatant = combat.combatants.find((c) => c.id === selectedId);
            if (combatant && window.confirm(`Kämpfer "${combatant.name}" aus Initiative entfernen?`)) {
              // Find next creature in sorted order to focus after deletion
              const currentIndex = sorted.findIndex((c) => c.id === selectedId);
              const nextCombatant = sorted[currentIndex + 1] ?? sorted[0];
              void removeCombatant(selectedId);
              setSelectedId(nextCombatant?.id);
            }
          }
          break;
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    combat.status,
    nextTurn,
    previousTurn,
    pauseCombat,
    resumeCombat,
    changeHp,
    active?.id,
    leftTab,
    selectedMonsterName,
    selectedEncounterId,
    selectedId,
    removeCombatant,
    deleteMonster,
    deleteEncounter,
    showInitDialog,
    showAddForm,
    showConditionDialog.open,
    showSaveEncounter,
    showCreaturesList,
    showDamage,
    editingCharacter,
    pendingInitiative,
  ]);

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const bundle = parseImprovedInitiative(JSON.parse(text));
      await importBundle(bundle);
      const storeError = useCombatStore.getState().error;
      const parts = [
        `${bundle.monsters.length} Monster`,
        `${bundle.players.length} Spieler`,
        `${bundle.encounters.length} Encounters`,
      ];
      let message = `Import abgeschlossen: ${parts.join(", ")}`;
      if (storeError) message += `\n\nFehler: ${storeError}`;
      alert(message);
    } catch (err) {
      alert("Import fehlgeschlagen: " + (err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  const statusConfig: Record<string, { label: string; color: string }> = {
    preparing: { label: "Vorbereitung", color: "text-primary" },
    active: { label: "Aktiv", color: "text-success animate-glow" },
    paused: { label: "Pausiert", color: "text-warning" },
  };
  const status = statusConfig[combat.status] ?? statusConfig.preparing;

  const selected = sorted.find((c) => c.id === selectedId) ?? active;

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden">
      {/* Header */}
      <Card variant="elevated" className="shrink-0">
        <div className="flex items-center justify-between gap-2 p-2">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-serif font-bold text-text">
              {combat.name}
            </h1>
            <Badge
              variant={
                combat.status === "active"
                  ? "success"
                  : combat.status === "paused"
                    ? "warning"
                    : "default"
              }
              className="px-1.5 py-0 text-xs font-bold"
            >
              {status.label}
            </Badge>
            <span className="text-text-muted text-sm font-serif">
              Runde {combat.round}
            </span>
            <span className="text-xs text-text-muted">DM-Ansicht</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              onClick={() => navigate("/")}
              variant="secondary"
              size="sm"
              title="Zur Startseite"
              aria-label="Zur Startseite"
            >
              ← Zurück
            </Button>
            <Button
              onClick={() => setShowDamage(true)}
              variant="secondary"
              size="sm"
              disabled={combat.combatants.length === 0}
            >
              Schaden
            </Button>
            <div className="relative">
              <Button
                onClick={() => setShowShortcuts((v) => !v)}
                variant="secondary"
                size="sm"
                title="Shortcuts (?)"
                aria-label="Shortcuts anzeigen"
              >
                ?
              </Button>
              {showShortcuts && (
                <div className="absolute right-0 mt-1 z-50 w-64 bg-surface border border-border rounded-lg shadow-lg p-3 text-xs space-y-1">
                  <div className="font-semibold text-text mb-1">Shortcuts</div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Nächster Zug</span>
                    <span>→ / Leertaste</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Vorheriger Zug</span>
                    <span>←</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Kampf starten</span>
                    <span>Enter</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Pause / Fortsetzen</span>
                    <span>P</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Schaden-Dialog</span>
                    <span>D</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">1 Schaden</span>
                    <span>− (Umschalt: 5)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">1 Heilung</span>
                    <span>+ (Umschalt: 5)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Löschen (Initiative / Encounter)</span>
                    <span>Entf / Rückschritt</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Diese Übersicht</span>
                    <span>?</span>
                  </div>
                </div>
              )}
            </div>
            <Button
              onClick={async () => {
                const url = `${window.location.origin}/play/${combat.id}`;
                try {
                  await navigator.clipboard.writeText(url);
                  alert("Spieler-Link kopiert:\n" + url);
                } catch {
                  prompt("Spieler-Link kopieren:", url);
                }
              }}
              variant="secondary"
              size="sm"
            >
              Spieler-Link
            </Button>
            {combat.status === "preparing" && (
              <Button onClick={openStartDialog} size="sm">
                Kampf starten
              </Button>
            )}
            {combat.status === "active" && (
              <Button onClick={pauseCombat} variant="secondary" size="sm">
                Pausieren
              </Button>
            )}
            {combat.status === "paused" && (
              <Button onClick={resumeCombat} variant="success" size="sm">
                Fortsetzen
              </Button>
            )}
          </div>
        </div>
      </Card>

      {actionFeedback && (
        <div className="fixed bottom-4 right-4 z-[60] w-[min(24rem,calc(100vw-2rem))]">
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-3 rounded-lg border px-3 py-2 text-sm shadow-dnd ${
              actionFeedback.tone === "error"
                ? "border-red-500/40 bg-surface text-text"
                : "border-border bg-surface text-text"
            }`}
          >
            <span className="flex-1">{actionFeedback.message}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setActionFeedback(null)}
              aria-label="Hinweis schließen"
            >
              ✕
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* Left: tabs */}
        <div
          className="shrink-0 border-r border-border flex flex-col"
          style={{ width: leftWidth }}
        >
          <div className="flex border-b border-border">
            {(["creatures", "players", "encounters"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setLeftTab(t)}
                className={`flex-1 text-xs py-2 ${leftTab === t ? "border-b-2 border-primary text-primary" : "text-text-muted"}`}
              >
                {t === "creatures"
                  ? "Kreaturen"
                  : t === "players"
                    ? "Spieler"
                    : "Encounters"}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {leftTab === "creatures" && (
              <MonsterManager open onClose={() => {}} />
            )}
            {leftTab === "players" && (
              <div className="space-y-2">
                {creatures.length === 0 ? (
                  <div className="py-6 text-center text-text-muted text-sm">
                    Keine Spieler vorhanden.
                  </div>
                ) : (
                  <FolderGroups
                    items={creatures}
                    getFolder={(c) => c.folder}
                    getId={(c) => c.name}
                    renderItem={(c) => (
                      <div
                        key={c.name}
                        className="flex items-center gap-1 bg-surface-2 rounded"
                        onClick={() => setSelectedEncounterId(null)}
                      >
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            addCombatant(characterSheetToCombatant(c, true));
                          }}
                          className="flex-1 text-left p-2 text-sm"
                        >
                          {c.name}
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingCharacter(c);
                          }}
                          title="Charakter bearbeiten"
                          aria-label={`Charakter ${c.name} bearbeiten`}
                          className="p-2 text-text-muted hover:text-text text-sm"
                        >
                          ✏️
                        </button>
                      </div>
                    )}
                  />
                )}
              </div>
            )}
            {leftTab === "encounters" && (
              <div className="space-y-2">
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    setSaveName(combat.name);
                    setSaveFolder("");
                    setSavePlayers(false);
                    setShowSaveEncounter(true);
                  }}
                >
                  Aktuellen Kampf speichern
                </Button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleImportFile}
                />
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  disabled={importing}
                  onClick={() => importInputRef.current?.click()}
                >
                  {importing ? "Importiere…" : "Importieren (Improved Initiative)"}
                </Button>
                {encounters.length > 0 && (
                  <Button
                    size="sm"
                    variant="secondary"
                    className="w-full"
                    onClick={() => exportEncounters(encounters)}
                  >
                    Alle Encounters exportieren
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full"
                  onClick={() => exportBundle(creatures, monsters.filter((m) => m.source !== "imported"), encounters)}
                >
                  Alle Daten exportieren
                </Button>
                <FolderGroups
                  items={encounters}
                  getFolder={(e) => e.folder}
                  getId={(e) => e.id}
                  defaultCollapsed
                  renderItem={(e) => (
                    <div
                      className="flex items-center gap-1 bg-surface-2 rounded"
                      onClick={() => setSelectedEncounterId(e.id)}
                    >
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          addCombatants(e.combatants);
                        }}
                        className="flex-1 text-left p-2 text-sm"
                      >
                        {e.name}
                      </button>
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          exportEncounter(e);
                        }}
                        title="Encounter exportieren"
                        aria-label={`Encounter ${e.name} exportieren`}
                        className="p-2 text-text-muted hover:text-text text-sm"
                      >
                        ⬇️
                      </button>
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          if (window.confirm(`Encounter "${e.name}" wirklich löschen?`)) {
                            deleteEncounter(e.id);
                            setSelectedEncounterId(null);
                          }
                        }}
                        title="Encounter löschen"
                        aria-label={`Encounter ${e.name} löschen`}
                        className="p-2 text-text-muted hover:text-danger text-sm"
                      >
                        🗑️
                      </button>
                    </div>
                  )}
                />
              </div>
            )}
          </div>
          <div className="shrink-0 p-3 border-t border-border">
            <Button
              size="sm"
              className="w-full"
              onClick={() => setShowAddForm(true)}
            >
              + Kreatur
            </Button>
          </div>
        </div>

        {/* Center: Initiative list */}
        <div
          className="w-1 shrink-0 cursor-col-resize bg-border hover:bg-primary transition-colors"
          onMouseDown={(e) => startResize(e, "left")}
          role="separator"
          aria-orientation="vertical"
        />
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="flex gap-2 mb-2">
            <Button
              onClick={previousTurn}
              disabled={combat.status !== "active"}
              variant="secondary"
              size="sm"
              className="flex-1"
            >
              ←
            </Button>
            <Button
              onClick={nextTurn}
              disabled={combat.status !== "active"}
              size="sm"
              className="flex-1"
            >
              →
            </Button>
          </div>
          {sorted.length === 0 && (
            <div className="py-10 text-center text-text-muted text-sm">
              Keine Kreaturen im Kampf.
            </div>
          )}
          {sorted.map((c, index) => (
            <div
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              draggable
              onDragStart={() => setDragIndex(index)}
              onDragOver={(e) => {
                e.preventDefault();
                setOverIndex(index);
              }}
              onDrop={() => handleDrop(index)}
              onDragEnd={() => {
                setDragIndex(null);
                setOverIndex(null);
              }}
              className={`cursor-pointer ${
                overIndex === index && dragIndex !== index
                  ? "ring-2 ring-primary rounded-xl"
                  : ""
              } ${dragIndex === index ? "opacity-50" : ""}`}
            >
              <CombatantCard
                combatant={c}
                isActive={c.id === active?.id}
                isDead={c.isDead}
              />
            </div>
          ))}
        </div>

        {/* Right: Details */}
        <div
          className="w-1 shrink-0 cursor-col-resize bg-border hover:bg-primary transition-colors"
          onMouseDown={(e) => startResize(e, "right")}
          role="separator"
          aria-orientation="vertical"
        />
        <div
          className="shrink-0 border-l border-border p-3 overflow-y-auto"
          style={{ width: rightWidth }}
        >
          <h3 className="font-serif font-semibold text-text mb-2">Details</h3>
          {selected ? (
            <div className="text-sm space-y-2">
              <div className="text-lg font-serif font-bold text-text">
                {selected.name}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">TP</div>
                  <div className="font-medium text-text">
                    {selected.hp}/{selected.maxHp}
                  </div>
                </div>
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">AC</div>
                  <div className="font-medium text-text">
                    {selected.armorClass}
                  </div>
                </div>
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">INI</div>
                  <div className="font-medium text-text">
                    {signedValue(selected.initiative)}
                  </div>
                </div>
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">Bewegung</div>
                  <div className="font-medium text-text">
                    {selected.movementRate !== undefined
                      ? `${selected.movementRate} m`
                      : "–"}
                  </div>
                </div>
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">Passive Wahrnehmung</div>
                  <div className="font-medium text-text">
                    {selected.passivePerception !== undefined
                      ? selected.passivePerception
                      : "–"}
                  </div>
                </div>
                <div className="bg-surface-2 rounded p-2">
                  <div className="text-xs text-text-muted">HG</div>
                  <div className="font-medium text-text">
                    {selected.challengeRating}
                  </div>
                </div>
              </div>
              <div className="bg-surface-2 rounded p-2">
                <div className="text-xs text-text-muted mb-1">Attribute</div>
                <div className="grid grid-cols-3 gap-1 text-center text-xs">
                  {[
                    { label: "STR", value: selected.strength },
                    { label: "GES", value: selected.dexterity },
                    { label: "KON", value: selected.constitution },
                    { label: "INT", value: selected.intelligence },
                    { label: "WEI", value: selected.wisdom },
                    { label: "CHA", value: selected.charisma },
                  ].map((attr) => (
                    <div key={attr.label} className="bg-surface-2 rounded p-2">
                      <div className="text-text-muted">{attr.label}</div>
                      <div className="font-medium text-text">
                        {attr.value ?? "–"}
                      </div>
                      <div className="text-text-muted text-[10px]">
                        Mod: {attributeModifier(attr.value)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              {selected.senses?.length ? (
                <div>
                  <span className="font-medium text-text">Sinne:</span>{" "}
                  {selected.senses.join(", ")}
                </div>
              ) : null}
              {selected.languages?.length ? (
                <div>
                  <span className="font-medium text-text">Sprachen:</span>{" "}
                  {selected.languages.map((l) => translateLanguage(l)).join(", ")}
                </div>
              ) : null}
              {selected.damageResistances?.length ? (
                <div>
                  <span className="font-medium text-text">Resistenzen:</span>{" "}
                  {selected.damageResistances.join(", ")}
                </div>
              ) : null}
              {selected.damageImmunities?.length ? (
                <div>
                  <span className="font-medium text-text">Immunitäten:</span>{" "}
                  {selected.damageImmunities.join(", ")}
                </div>
              ) : null}
              {selected.conditionImmunities?.length ? (
                <div>
                  <span className="font-medium text-text">
                    Status-Immunitäten:
                  </span>{" "}
                  {selected.conditionImmunities.join(", ")}
                </div>
              ) : null}
              {selected.traits?.length ? (
                <div className="mt-2">
                  <div className="font-medium text-text mb-1">Merkmale</div>
                  {selected.traits.map((t, i) => (
                    <div key={i} className="mb-2 p-2 bg-surface-2 rounded">
                      <span className="font-medium text-text">{t.name}</span>
                      <div className="text-text-muted">{t.description}</div>
                    </div>
                  ))}
                </div>
              ) : null}
{selected && (
                <>
                  <ActionButtons
                    combatant={selected}
                    rules={rules}
                    onAction={handleActionClick}
                  />
                  <div className="pt-2 border-t border-border">
                    <Button variant="ghost" size="sm" asChild className="w-full">
                      <Link to="/combat/event-actions/action-events">
                        ⚡ Aktions-Events verwalten
                      </Link>
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="text-text-muted text-sm">Keine Auswahl</div>
          )}
        </div>
      </div>

      {showInitDialog && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface p-4 rounded w-96 max-h-[80vh] overflow-y-auto">
            <h3 className="font-bold mb-3">Initiative würfeln</h3>
            {combat.combatants.map((c) => (
              <div key={c.id} className="flex items-center gap-2 mb-2">
                <span className="flex-1 text-sm">{c.name}</span>
                <Input
                  type="number"
                  value={initValues[c.id] ?? 0}
                  onChange={(e) =>
                    setInitValues((v) => ({
                      ...v,
                      [c.id]: Number(e.target.value),
                    }))
                  }
                  className="w-20"
                />
              </div>
            ))}
            <div className="flex gap-2 mt-3">
              <Button onClick={confirmStart} size="sm">
                Starten
              </Button>
              <Button
                onClick={() => setShowInitDialog(false)}
                variant="secondary"
                size="sm"
              >
                Abbrechen
              </Button>
            </div>
          </div>
        </div>
      )}
      {pendingInitiative && pendingInitiative.length > 0 && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          onClick={() => cancelInitiative()}
        >
          <div
            className="bg-surface p-4 rounded w-96 max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-bold mb-3">Initiative für neue Kreatur(en)</h3>
            {pendingInitiative.map((cid) => {
              const combatant = combat.combatants.find((c) => c.id === cid);
              const value = newInitValues[cid] ?? {
                initiative: 0,
                hidden: false,
              };
              return (
                <div key={cid} className="flex items-center gap-2 mb-2">
                  <span className="flex-1 text-sm">
                    {combatant?.name ?? cid}
                  </span>
                  <Input
                    type="number"
                    value={value.initiative}
                    onChange={(e) =>
                      setNewInitValues((v) => ({
                        ...v,
                        [cid]: {
                          ...value,
                          initiative: Number(e.target.value),
                        },
                      }))
                    }
                    className="w-24"
                  />
                  <label className="flex items-center gap-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!value.hidden}
                      onChange={(e) =>
                        setNewInitValues((v) => ({
                          ...v,
                          [cid]: {
                            ...value,
                            hidden: !e.target.checked,
                          },
                        }))
                      }
                      className="rounded text-primary bg-surface border border-border focus:ring-primary"
                    />
                    <span className="text-xs text-text">sichtbar</span>
                  </label>
                </div>
              );
            })}
            <div className="flex gap-2 mt-3">
              <Button onClick={() => submitInitiative(newInitValues)} size="sm">
                Übernehmen
              </Button>
              <Button
                onClick={() => cancelInitiative()}
                variant="secondary"
                size="sm"
              >
                Abbrechen
              </Button>
            </div>
          </div>
        </div>
      )}
      <DamageDialog
        open={showDamage}
        onClose={() => setShowDamage(false)}
        combatants={combat.combatants}
        defaultTargetId={selected?.id}
        onApply={(targetId, delta) => changeHp(targetId, delta)}
      />
      {editingCharacter && (
        <CharacterEditDialog
          character={editingCharacter}
          onClose={() => setEditingCharacter(null)}
          onSaved={handleCharacterSaved}
        />
      )}
      {showAddForm && (
        <AddCombatantForm
          open
          onClose={() => setShowAddForm(false)}
          onAdd={handleAddCombatant}
        />
      )}
      {showCreaturesList && (
        <AddCreaturesFromList
          open
          onClose={() => setShowCreaturesList(false)}
          onAdd={handleAddCreatures}
          creatures={creatures}
          loading={creaturesLoading}
        />
      )}
      {showSaveEncounter && (
        <Dialog open={showSaveEncounter} onClose={() => setShowSaveEncounter(false)} title="Begegnung speichern">
          <div className="space-y-3">
            <Input value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder="Name" />
            <Input value={saveFolder} onChange={(e) => setSaveFolder(e.target.value)} placeholder="Ordner (optional)" list="folder-list" />
            <datalist id="folder-list">
              {[...new Set(encounters.map((e) => e.folder).filter(Boolean))].map((f) => (
                <option key={f} value={f} />
              ))}
            </datalist>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={savePlayers} onChange={(e) => setSavePlayers(e.target.checked)} />
              Spieler ebenfalls speichern
            </label>
            <Button
              className="w-full"
              onClick={async () => {
                if (!saveName.trim()) return;
                try {
                  const combatants = savePlayers
                    ? combat.combatants
                    : combat.combatants.filter((c) => c.type !== "player");
                  const now = new Date().toISOString();
                  await saveEncounter({
                    id: crypto.randomUUID(),
                    name: saveName.trim(),
                    folder: saveFolder.trim() || undefined,
                    combatants,
                    updatedAt: now,
                    createdAt: now,
                  });
                  setShowSaveEncounter(false);
                } catch (e) {
                  alert("Speichern fehlgeschlagen: " + (e as Error).message);
                }
              }}
            >
              Speichern
            </Button>
          </div>
        </Dialog>
      )}
      {actionEventContext && (
        <ActionEventAssignmentDialog
          open
          context={actionEventContext}
          onClose={() => setActionEventContext(null)}
          onFired={(result) =>
            setActionFeedback({
              message: `Aktion ausgelöst (${result.fired} Regel/Regeln${
                result.failed > 0 ? `, ${result.failed} Fehler` : ""
              }).`,
              tone: result.failed > 0 ? "error" : "success",
            })
          }
          onDeleted={() =>
            setActionFeedback({
              message: "Aktions-Event gelöscht.",
              tone: "info",
            })
          }
        />
      )}
    </div>
  );
}
