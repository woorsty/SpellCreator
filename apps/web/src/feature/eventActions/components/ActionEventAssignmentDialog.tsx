import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type {
  ActionContext,
  ActionTargetType,
  EventAction,
} from "../types";
import { ACTION_TARGET_LABELS } from "../types";
import { useActionEventStore } from "../store/ActionEventStore";
import { findMatchingActionEventRules } from "../utils/actionEventMatching";
import { Dialog } from "../../../component/ui/Dialog";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Label } from "../../../component/ui/Label";
import { Badge } from "../../../component/ui/Badge";
import { Card } from "../../../component/ui/Card";
import { ActionBuilder } from "./ActionBuilder";
import { store } from "../../soundboard/db/storage";
import type { Sound } from "../../soundboard/types";

type ActionEventAssignmentDialogProps = {
  open: boolean;
  context: ActionContext;
  onClose: () => void;
  onFired?: (result: { fired: number; failed: number }) => void;
  onDeleted?: () => void;
};

export function ActionEventAssignmentDialog({
  open,
  context,
  onClose,
  onFired,
  onDeleted,
}: ActionEventAssignmentDialogProps) {
  const navigate = useNavigate();

  const {
    rules,
    createRule,
    updateRule,
    deleteRule,
    fireAction,
    fetchRules,
  } = useActionEventStore();

  const [selectedId, setSelectedId] = useState("");
  const [condition, setCondition] = useState("");
  const [scopeToCombatant, setScopeToCombatant] = useState(true);
  const [newName, setNewName] = useState("");
  const [newActionType, setNewActionType] = useState<ActionTargetType>(
    context.actionType,
  );
  const [newActionName, setNewActionName] = useState(context.action.name);
  const [newActions, setNewActions] = useState<EventAction[]>([]);
  const [availableSounds, setAvailableSounds] = useState<
    { id: string; name: string }[]
  >([]);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const initializedKey = useRef<string | null>(null);

  const actionKey = `${context.actionType}\u0000${context.action.name}`;
  const combatantId = context.combatant.id;

  const candidates = useMemo(
    () =>
      rules.filter(
        (rule) =>
          rule.actionType === context.actionType &&
          rule.actionName === context.action.name,
      ),
    [rules, context.actionType, context.action.name],
  );

  const selectedRule = rules.find((rule) => rule.id === selectedId);
  const hasEnabledMatch = findMatchingActionEventRules(rules, context).length > 0;

  useEffect(() => {
    let cancelled = false;
    void store
      .getAll<Sound>("sounds")
      .then((sounds) => {
        if (cancelled) return;
        setAvailableSounds(sounds.map((sound) => ({ id: sound.id, name: sound.name })));
      })
      .catch(() => {
        // Sound library not available; the action builder still works without options.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!open) {
      initializedKey.current = null;
      return;
    }

    const key = `${actionKey}\u0000${combatantId}`;
    if (initializedKey.current === key) return;
    initializedKey.current = key;

    void fetchRules();
    setError("");
    setFeedback(null);

    if (candidates.length === 0) {
      setSelectedId("");
      setNewName("");
      setNewActionType(context.actionType);
      setNewActionName(context.action.name);
      setNewActions([]);
      setCondition("");
      setScopeToCombatant(true);
      return;
    }

    const preferred =
      candidates.find(
        (rule) => rule.enabled && rule.combatantId === combatantId,
      ) ??
      candidates.find((rule) => rule.enabled) ??
      candidates[0];

    setSelectedId(preferred?.id ?? "");
    setCondition(preferred?.condition ?? "");
    setScopeToCombatant(true);
  }, [
    open,
    rules,
    actionKey,
    combatantId,
    candidates,
    fetchRules,
    context.actionType,
    context.action.name,
  ]);

  const handleSave = async () => {
    if (candidates.length === 0) {
      if (!newName.trim()) {
        setError("Name ist erforderlich");
        return;
      }
      if (newActions.length === 0) {
        setError("Mindestens eine Aktion (Was passiert?) ist erforderlich");
        return;
      }
    } else if (!selectedRule) {
      setError("Bitte zuerst eine Regel auswählen.");
      return;
    }

    setBusy(true);
    setError("");
    setFeedback(null);

    try {
      let ruleId = selectedRule?.id;

      if (candidates.length === 0) {
        const created = await createRule({
          name: newName.trim(),
          actionType: newActionType,
          actionName: newActionName.trim(),
          actions: newActions,
        });
        ruleId = created.id;
        setSelectedId(created.id);
        setCondition(condition);
        setScopeToCombatant(scopeToCombatant);
      }

      if (!ruleId) {
        setError("Bitte zuerst eine Regel auswählen.");
        return;
      }

      await updateRule(ruleId, {
        combatantId: scopeToCombatant ? combatantId : undefined,
        condition: condition.trim() || undefined,
        enabled: true,
      });

      const result = await fireAction(context);
      const failureSuffix = result.failed > 0 ? `, ${result.failed} Fehler` : "";
      if (result.fired > 0) {
        setFeedback(`Ausgelöst: ${result.fired} Regel/Regeln${failureSuffix}.`);
        onFired?.(result);
        onClose();
      } else {
        setFeedback(
          "Regel gespeichert, aber die Bedingung ist derzeit nicht erfüllt.",
        );
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleEditSelectedRule = () => {
    if (!selectedRule) return;
    onClose();
    navigate(`/combat/event-actions/action-events/${selectedRule.id}`);
  };

  const handleDeleteSelectedRule = async () => {
    if (!selectedRule) return;
    if (!window.confirm(`Aktions-Event "${selectedRule.name}" wirklich löschen?`)) {
      return;
    }
    try {
      await deleteRule(selectedRule.id);
      onClose();
      onDeleted?.();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={
        candidates.length === 0
          ? "Aktions-Event erstellen"
          : "Aktion zuweisen oder Bedingung anpassen"
      }
    >
      <div className="space-y-4">
        <div className="bg-surface-2 rounded-lg p-3 text-sm">
          <div>
            <span className="text-text-muted">Kreatur:</span>{" "}
            {context.combatant.name}
          </div>
          <div>
            <span className="text-text-muted">Aktion:</span>{" "}
            {ACTION_TARGET_LABELS[context.actionType]} – {context.action.name}
          </div>
          {hasEnabledMatch && (
            <div className="text-warning mt-1">
              Es gibt eine passende Regel, aber keine Bedingung, die aktuell
              erfüllt ist.
            </div>
          )}
        </div>

        {candidates.length === 0 ? (
          <div className="space-y-4">
            <p className="text-sm text-text-muted">
              Für diese Aktion existiert noch kein Aktions-Event. Lege die
              Folgeschritte direkt hier fest. Nach dem Speichern wird die Regel
              für diese Kreatur und Aktion ausgeführt.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Name</Label>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="z. B. Feuertod bei Feuertod-Aktion"
                />
              </div>
              <div className="space-y-2">
                <Label>Ziel-Aktion (Typ)</Label>
                <Input
                  value={ACTION_TARGET_LABELS[newActionType]}
                  readOnly
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Aktions-Name</Label>
              <Input value={newActionName} readOnly />
            </div>

            <div className="space-y-2">
              <Label>Was passiert (Aktionen)</Label>
              <ActionBuilder
                actions={newActions}
                onChange={setNewActions}
                availableSounds={availableSounds}
              />
            </div>

            <div className="space-y-2">
              <Label>Bedingung (JavaScript-Ausdruck)</Label>
              <textarea
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 rounded bg-surface border border-border text-text font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                placeholder="combatant.hp < combatant.maxHp / 2"
              />
              <p className="text-xs text-text-muted">
                Verfügbar: <code>combatant</code>, <code>action</code>,{" "}
                <code>actionType</code>. Das Ergebnis muss <code>true</code>{" "}
                sein. Fehler werden als „Bedingung nicht erfüllt“ behandelt.
              </p>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={scopeToCombatant}
                onChange={(e) => setScopeToCombatant(e.target.checked)}
                className="rounded bg-surface border-border text-primary focus:ring-primary"
              />
              Nur diese Kreatur
            </label>
            <p className="text-xs text-text-muted">
              Wenn deaktiviert, gilt die Regel global für alle Kreaturen.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-2">
              <Label>Regel</Label>
              <select
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  const rule = rules.find((r) => r.id === e.target.value);
                  setCondition(rule?.condition ?? "");
                  setError("");
                  setFeedback(null);
                }}
                className="w-full px-3 py-2 rounded bg-surface border border-border text-text focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {candidates.map((rule) => (
                  <option key={rule.id} value={rule.id}>
                    {rule.name}
                    {rule.enabled ? " (Aktiv)" : " (Inaktiv)"}
                    {rule.combatantId ? " (Kreatur-spezifisch)" : " (Global)"}
                  </option>
                ))}
              </select>
              {selectedRule && (
                <div className="flex flex-wrap gap-2 text-xs text-text-muted">
                  <Badge
                    variant={selectedRule.enabled ? "success" : "default"}
                    className="px-2 py-0.5"
                  >
                    {selectedRule.enabled ? "Aktiv" : "Inaktiv"}
                  </Badge>
                  {selectedRule.combatantId ? (
                    <Badge variant="info" className="px-2 py-0.5">
                      Kreatur-spezifisch
                    </Badge>
                  ) : (
                    <Badge variant="default" className="px-2 py-0.5">
                      Global
                    </Badge>
                  )}
                  <span>
                    {selectedRule.actions.length} Aktion(en)
                  </span>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={scopeToCombatant}
                  onChange={(e) => setScopeToCombatant(e.target.checked)}
                  className="rounded bg-surface border-border text-primary focus:ring-primary"
                />
                Nur diese Kreatur
              </label>
              <p className="text-xs text-text-muted">
                Wenn deaktiviert, gilt die Regel global für alle Kreaturen.
              </p>
            </div>

            <div className="space-y-2">
              <Label>Bedingung (JavaScript-Ausdruck)</Label>
              <textarea
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                rows={5}
                className="w-full px-3 py-2 rounded bg-surface border border-border text-text font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
                placeholder="combatant.hp < combatant.maxHp / 2"
              />
              <p className="text-xs text-text-muted">
                Verfügbar: <code>combatant</code>, <code>action</code>,{" "}
                <code>actionType</code>. Das Ergebnis muss <code>true</code>{" "}
                sein. Fehler werden als „Bedingung nicht erfüllt“ behandelt.
              </p>
            </div>
          </>
        )}

        {candidates.length > 0 && (
          <div className="rounded-lg border border-border bg-surface-2 p-3 space-y-2">
            <div className="text-sm font-medium text-text">Event verwalten</div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={handleEditSelectedRule}
                disabled={!selectedRule}
              >
                Im Event-Manager bearbeiten
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleDeleteSelectedRule}
                disabled={!selectedRule || busy}
              >
                Event löschen
              </Button>
            </div>
            <p className="text-xs text-text-muted">
              Die Bedingung kannst du direkt oben anpassen. „Bearbeiten“ öffnet
              das vollständige Event im Event-Manager (Name, Aktionstyp,
              Aktionsname, Folgeschritte). „Löschen“ entfernt die Regel
              (bei globalen Regeln für alle Kreaturen).
            </p>
          </div>
        )}

        {error && (
          <Card variant="outlined" className="p-3 border-red-500/30">
            <p className="text-sm text-red-300">{error}</p>
          </Card>
        )}

        {feedback && (
          <Card variant="outlined" className="p-3 border-primary/30">
            <p className="text-sm text-text">{feedback}</p>
          </Card>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Abbrechen
          </Button>
          <Button
            onClick={handleSave}
            disabled={busy || (candidates.length > 0 && !selectedRule)}
          >
            {busy
              ? "Speichern…"
              : candidates.length === 0
                ? "Event speichern und ausführen"
                : "Regel speichern und ausführen"}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}