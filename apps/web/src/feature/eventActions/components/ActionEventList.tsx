import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useActionEventStore } from "../store/ActionEventStore";
import { ACTION_TARGET_LABELS } from "../types";
import type { ActionEventRule } from "../types";
import {
  parseActionEventsFile,
  serializeActionEvents,
} from "../utils/actionEventTransfer";
import { Card } from "../../../component/ui/Card";
import { Button } from "../../../component/ui/Button";
import { Badge } from "../../../component/ui/Badge";
import { Separator } from "../../../component/ui/Separator";
import { Dialog } from "../../../component/ui/Dialog";

export function ActionEventList() {
  const navigate = useNavigate();
  const {
    rules,
    setEnabled,
    deleteRule,
    createRule,
    updateRule,
    importRules,
    fetchRules,
  } = useActionEventStore();

  const [showHelp, setShowHelp] = useState(false);
  const [pendingImport, setPendingImport] = useState<ActionEventRule[] | null>(
    null,
  );
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void fetchRules();
  }, [fetchRules]);

  const handleToggle = (id: string, enabled: boolean) => {
    void setEnabled(id, enabled);
  };

  const handleDuplicate = async (rule: ActionEventRule) => {
    try {
      const copy = await createRule({
        name: `${rule.name} (Kopie)`,
        actionType: rule.actionType,
        actionName: rule.actionName,
        combatantId: rule.combatantId,
        actions: rule.actions,
      });
      await updateRule(copy.id, {
        condition: rule.condition,
        enabled: rule.enabled,
      });
    } catch (err) {
      alert("Duplizieren fehlgeschlagen: " + (err as Error).message);
    }
  };

  const handleDelete = async (rule: ActionEventRule) => {
    if (!window.confirm(`Aktions-Event "${rule.name}" wirklich löschen?`)) return;
    try {
      await deleteRule(rule.id);
    } catch (err) {
      alert("Löschen fehlgeschlagen: " + (err as Error).message);
    }
  };

  const handleExport = () => {
    if (rules.length === 0) {
      alert("Es gibt noch keine Aktions-Events zum Exportieren.");
      return;
    }

    const blob = new Blob([serializeActionEvents(rules)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `action-events-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setImportStatus(`${rules.length} Event(s) exportiert.`);
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const imported = parseActionEventsFile(text);
      setPendingImport(imported);
      setImportStatus(null);
    } catch (err) {
      alert("Import fehlgeschlagen: " + (err as Error).message);
    } finally {
      input.value = "";
    }
  };

  const handleImportConfirm = (mode: "replace" | "merge") => {
    if (!pendingImport) return;
    try {
      importRules(pendingImport, mode);
      setImportStatus(
        mode === "replace"
          ? `${pendingImport.length} Event(s) ersetzt.`
          : `${pendingImport.length} Event(s) zusammengeführt.`,
      );
      setPendingImport(null);
    } catch (err) {
      alert("Import fehlgeschlagen: " + (err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-text dnd-gradient-text">
            Aktions-Events
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Definiere, was passiert, wenn im Kampf eine Aktion, Bonusaktion oder
            legendarische Aktion angeklickt wird. Die Bedingung legst du im
            Kampf-Manager fest.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleExport}>
            ⬇ Exportieren
          </Button>
          <Button variant="secondary" size="sm" onClick={handleImportClick}>
            ⬆ Importieren
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setShowHelp(true)}>
            ❓ Hilfe
          </Button>
          <Button onClick={() => navigate("/combat/event-actions/action-events/new")}>
            + Neues Aktions-Event
          </Button>
        </div>
      </div>

      {importStatus && (
        <Card variant="outlined" className="border-primary/30 p-3">
          <p className="text-sm text-text">{importStatus}</p>
        </Card>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={handleImportFile}
      />

      <Dialog
        open={showHelp}
        onClose={() => setShowHelp(false)}
        title="Aktions-Events – Anleitung"
      >
        <div className="space-y-4 max-w-2xl">
          <div className="space-y-2">
            <h3 className="font-semibold text-text">Konzept</h3>
            <p className="text-sm text-text-muted">
              Ein Aktions-Event reagiert auf einen Klick auf eine konkrete Aktion
              einer Kreatur. Du definierst den Ziel-Typ (Aktion, Bonusaktion oder
              legendarische Aktion), den exakten Aktionsnamen und die
              Folgeschritte. Die Bedingung wird im Kampf-Manager gesetzt.
            </p>
          </div>
          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Ziel-Aktion</h3>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li>
                <strong>Aktion:</strong> normale Aktionen aus dem Aktionsblock.
              </li>
              <li>
                <strong>Bonusaktion:</strong> Bonusaktionen, falls vorhanden.
              </li>
              <li>
                <strong>Legendarische Aktion:</strong> legendarische Aktionen,
                falls vorhanden.
              </li>
            </ul>
            <p className="text-sm text-text-muted">
              Der Aktionsname muss exakt dem Namen in der Kreatur entsprechen.
            </p>
          </div>
          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Folgeschritte</h3>
            <p className="text-sm text-text-muted">
              Unterstützt werden Soundboard-Abspielen/-Stoppen, Home-Assistant-
              Services und -Toggles, HTTP-Requests sowie Custom-Actions. Custom-
              Actions werden nicht inline ausgeführt.
            </p>
          </div>
          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Bedingung</h3>
            <p className="text-sm text-text-muted">
              Die Bedingung ist ein JavaScript-Ausdruck mit den Variablen{" "}
              <code>combatant</code>, <code>action</code> und{" "}
              <code>actionType</code>. Sie muss <code>true</code> liefern, damit
              das Event feuert. Fehler werden als „Bedingung nicht erfüllt“
              behandelt.
            </p>
            <p className="text-sm text-text-muted">
              Beispiel: <code>combatant.hp &lt; combatant.maxHp / 2</code>
            </p>
          </div>
          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Import/Export</h3>
            <p className="text-sm text-text-muted">
              Export erzeugt eine JSON-Datei mit allen Events. Import kann
              zusammenführen (gleiche IDs werden aktualisiert, neue hinzugefügt)
              oder alle aktuellen Events ersetzen. Die Datei enthält die Regeln
              inklusive Bedingung und Kreatur-Bindung.
            </p>
          </div>
        </div>
      </Dialog>

      <Dialog
        open={pendingImport !== null}
        onClose={() => setPendingImport(null)}
        title="Event-Import"
      >
        <div className="space-y-4">
          <p className="text-sm text-text-muted">
            {pendingImport?.length} Event(s) aus der Datei gefunden. Aktuell sind{" "}
            {rules.length} Event(s) vorhanden.
          </p>
          <p className="text-xs text-text-muted">
            „Zusammenführen“ aktualisiert vorhandene Events mit gleicher ID und
            fügt neue hinzu. „Ersetzen“ löscht alle aktuellen Events und
            ersetzt sie durch den Inhalt der Datei.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="secondary" onClick={() => setPendingImport(null)}>
              Abbrechen
            </Button>
            <Button
              variant="secondary"
              onClick={() => handleImportConfirm("merge")}
              disabled={!pendingImport || pendingImport.length === 0}
            >
              Zusammenführen
            </Button>
            <Button
              onClick={() => handleImportConfirm("replace")}
              disabled={!pendingImport || pendingImport.length === 0}
            >
              Ersetzen
            </Button>
          </div>
        </div>
      </Dialog>

      {rules.length === 0 && (
        <Card variant="elevated" className="text-center py-16">
          <div className="text-4xl mb-4 text-text-muted">⚡</div>
          <h3 className="text-lg font-medium text-text mb-2">
            Noch keine Aktions-Events
          </h3>
          <p className="text-text-muted text-sm max-w-xs mx-auto mb-4">
            Erstelle deine erste Regel für eine Aktion im Kampf.
          </p>
          <Button onClick={() => navigate("/combat/event-actions/action-events/new")}>
            Erstes Aktions-Event erstellen
          </Button>
        </Card>
      )}

      <Separator />

      <div className="space-y-2">
        {rules.map((rule: ActionEventRule) => (
          <Card
            key={rule.id}
            variant="elevated"
            className="cursor-pointer group hover:border-primary/50 transition-all duration-200"
          >
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-serif font-semibold text-text group-hover:text-primary truncate">
                  {rule.name}
                </h3>
                <Badge
                  variant={rule.enabled ? "success" : "default"}
                  className="px-2 py-0.5 text-[10px] shrink-0"
                >
                  {rule.enabled ? "Aktiv" : "Inaktiv"}
                </Badge>
                {rule.combatantId ? (
                  <Badge variant="info" className="px-2 py-0.5 text-[10px] shrink-0">
                    Kreatur-spezifisch
                  </Badge>
                ) : (
                  <Badge variant="default" className="px-2 py-0.5 text-[10px] shrink-0">
                    Global
                  </Badge>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handleToggle(rule.id, !rule.enabled)}
                  className="p-1.5 rounded text-text-muted hover:text-white hover:bg-surface-2 transition-colors"
                  title={rule.enabled ? "Deaktivieren" : "Aktivieren"}
                  aria-label={rule.enabled ? "Deaktivieren" : "Aktivieren"}
                >
                  {rule.enabled ? "🔕" : "🔔"}
                </button>
                <button
                  onClick={() => void handleDuplicate(rule)}
                  className="p-1.5 text-text-muted hover:text-primary transition-colors"
                  title="Duplizieren"
                  aria-label="Duplizieren"
                >
                  📋
                </button>
                <button
                  onClick={() => void handleDelete(rule)}
                  className="p-1.5 text-text-muted hover:text-red-400 transition-colors"
                  title="Löschen"
                  aria-label="Löschen"
                >
                  🗑️
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-sm mb-2">
              <span className="text-text">{ACTION_TARGET_LABELS[rule.actionType]}</span>
              <span className="text-text-muted">→</span>
              <span className="font-medium text-text">{rule.actionName}</span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
              <span>
                {rule.actions.length} Aktion(en)
                {rule.condition ? " · Bedingung gesetzt" : " · keine Bedingung"}
              </span>
              <div className="flex gap-1">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate(`/combat/event-actions/action-events/${rule.id}`)}
                >
                  Bearbeiten
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}