import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import type {
  ActionEventRule,
  ActionEventRuleDraft,
  ActionTargetType,
  EventAction,
} from "../types";
import { ACTION_TARGET_LABELS } from "../types";
import { useActionEventStore } from "../store/ActionEventStore";
import { ActionBuilder } from "./ActionBuilder";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Select } from "../../../component/ui/Select";
import { Label } from "../../../component/ui/Label";
import { Card } from "../../../component/ui/Card";
import { store } from "../../soundboard/db/storage";
import type { Sound } from "../../soundboard/types";

const ACTION_TARGET_TYPE_VALUES: ActionTargetType[] = [
  "action",
  "bonusAction",
  "legendaryAction",
];

function isActionTargetType(value: string | null): value is ActionTargetType {
  return value !== null && ACTION_TARGET_TYPE_VALUES.includes(value as ActionTargetType);
}

export function ActionEventEditor() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { rules, createRule, updateRule, fetchRules } = useActionEventStore();

  const isNew = !id;
  const existing = rules.find((r: ActionEventRule) => r.id === id) as
    | ActionEventRule
    | undefined;

  const queryActionType = searchParams.get("actionType");
  const queryActionName = searchParams.get("actionName") ?? "";

  const [name, setName] = useState(existing?.name ?? "");
  const [actionType, setActionType] = useState<ActionTargetType>(
    existing?.actionType ??
      (isActionTargetType(queryActionType) ? queryActionType : "action"),
  );
  const [actionName, setActionName] = useState(existing?.actionName ?? queryActionName);
  const [actions, setActions] = useState<EventAction[]>(existing?.actions ?? []);
  const [availableSounds, setAvailableSounds] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState("");
  const [initialized, setInitialized] = useState(isNew);

  useEffect(() => {
    void fetchRules();
  }, [fetchRules]);

  useEffect(() => {
    if (isNew || !existing || initialized) return;
    setName(existing.name);
    setActionType(existing.actionType);
    setActionName(existing.actionName);
    setActions(existing.actions);
    setInitialized(true);
  }, [isNew, existing, initialized]);

  useEffect(() => {
    let cancelled = false;
    void store
      .getAll<Sound>("sounds")
      .then((sounds) => {
        if (cancelled) return;
        setAvailableSounds(sounds.map((s) => ({ id: s.id, name: s.name })));
      })
      .catch(() => {
        // Sound library not available; the action builder still works without options.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name ist erforderlich");
      return;
    }
    if (!actionName.trim()) {
      setError("Aktions-Name ist erforderlich");
      return;
    }
    if (actions.length === 0) {
      setError("Mindestens eine Aktion (Was passiert?) ist erforderlich");
      return;
    }

    const draft: ActionEventRuleDraft = {
      name: name.trim(),
      actionType,
      actionName: actionName.trim(),
      actions,
    };

    try {
      if (isNew) {
        await createRule(draft);
      } else if (existing) {
        await updateRule(existing.id, draft);
      }
      navigate("/combat/event-actions/action-events");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <a href="/combat/event-actions/action-events">
              ← Zurück zu Aktions-Events
            </a>
          </Button>
          <h1 className="text-2xl font-serif font-bold text-text ml-2">
            {isNew ? "Neues Aktions-Event" : "Aktions-Event bearbeiten"}
          </h1>
        </div>
        <Button onClick={handleSave}>{isNew ? "Erstellen" : "Speichern"}</Button>
      </div>

      <div className="bg-surface-2 p-3 rounded-lg border border-border">
        <p className="text-xs text-text-muted">
          Hier definierst du <strong>was passiert</strong>, wenn eine Aktion im
          Kampf angeklickt wird. Die Bedingung (wann es auslöst) legst du im
          Kampf-Manager fest — hier nicht.
        </p>
      </div>

      {error && (
        <Card variant="outlined" className="p-3 border-red-500/30">
          <p className="text-sm text-red-300">{error}</p>
        </Card>
      )}

      <form onSubmit={handleSave} className="space-y-5 bg-surface p-6 rounded-xl border border-border">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label>Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="z. B. Feuertod bei Feuertod-Aktion"
            />
          </div>
          <div>
            <Label>Ziel-Aktion (Typ)</Label>
            <Select value={actionType} onChange={(e) => setActionType(e.target.value as ActionTargetType)}>
              {(Object.keys(ACTION_TARGET_LABELS) as ActionTargetType[]).map((t) => (
                <option key={t} value={t}>
                  {ACTION_TARGET_LABELS[t]}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <Label>Aktions-Name (exakt wie in der Kreatur)</Label>
          <Input
            value={actionName}
            onChange={(e) => setActionName(e.target.value)}
            placeholder="z. B. Feuertod, Angriff, Schlag"
          />
        </div>

        <div>
          <Label>Was passiert (Aktionen)</Label>
          <ActionBuilder actions={actions} onChange={setActions} availableSounds={availableSounds} />
        </div>
      </form>
    </div>
  );
}