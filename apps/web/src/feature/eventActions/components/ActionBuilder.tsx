import React, { useState } from "react";
import type { EventAction, ActionType } from "../types";
import { ACTION_TYPE_OPTIONS } from "../types";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Select } from "../../../component/ui/Select";
import { Label } from "../../../component/ui/Label";
import { Card } from "../../../component/ui/Card";
import { Badge } from "../../../component/ui/Badge";

interface ActionBuilderProps {
  actions: EventAction[];
  onChange: (actions: EventAction[]) => void;
  availableSounds?: { id: string; name: string }[];
}

export function ActionBuilder({ actions, onChange, availableSounds = [] }: ActionBuilderProps) {
  const [showAddAction, setShowAddAction] = useState(false);
  const [newActionType, setNewActionType] = useState<ActionType>("soundboard.play");

  const handleAddAction = () => {
    const newAction = createDefaultAction(newActionType);
    onChange([...actions, newAction]);
    setShowAddAction(false);
  };

  const handleRemoveAction = (index: number) => {
    onChange(actions.filter((_, i) => i !== index));
  };

  const handleActionChange = (index: number, field: string, value: unknown) => {
    const newActions = [...actions];
    const action = { ...newActions[index] };
    (action as Record<string, unknown>)[field] = value;
    newActions[index] = action as EventAction;
    onChange(newActions);
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const newActions = [...actions];
    [newActions[index - 1], newActions[index]] = [newActions[index], newActions[index - 1]];
    onChange(newActions);
  };

  const handleMoveDown = (index: number) => {
    if (index === actions.length - 1) return;
    const newActions = [...actions];
    [newActions[index], newActions[index + 1]] = [newActions[index + 1], newActions[index]];
    onChange(newActions);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Aktionen ({actions.length})</Label>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowAddAction(true)}
        >
          + Aktion hinzufügen
        </Button>
      </div>

      {showAddAction && (
        <Card variant="outlined" className="p-3 space-y-3">
          <div>
            <Label>Art der Aktion</Label>
            <Select
              value={newActionType}
              onChange={(e) => setNewActionType(e.target.value as ActionType)}
            >
              {ACTION_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setShowAddAction(false)}>
              Abbrechen
            </Button>
            <Button size="sm" onClick={handleAddAction}>
              Hinzufügen
            </Button>
          </div>
        </Card>
      )}

      {actions.length === 0 && !showAddAction && (
        <Card variant="outlined" className="p-8 text-center text-text-muted">
          <p>Keine Aktionen definiert. Klicke auf „+ Aktion hinzufügen“ um zu beginnen.</p>
        </Card>
      )}

      <div className="space-y-2">
        {actions.map((action, index) => (
          <Card key={index} variant="elevated" className="p-3 space-y-3">
            <div className="flex items-center justify-between">
              <Badge variant="info" className="text-xs">
                {ACTION_TYPE_OPTIONS.find((o) => o.value === action.type)?.label ?? action.type}
              </Badge>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMoveUp(index)}
                  disabled={index === 0}
                  aria-label="Nach oben verschieben"
                >
                  ▲
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleMoveDown(index)}
                  disabled={index === actions.length - 1}
                  aria-label="Nach unten verschieben"
                >
                  ▼
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveAction(index)}
                  className="text-red-400 hover:text-red-300"
                  aria-label="Entfernen"
                >
                  🗑️
                </Button>
              </div>
            </div>

            {renderActionFields(action, index, handleActionChange, availableSounds)}
          </Card>
        ))}
      </div>
    </div>
  );
}

function renderActionFields(
  action: EventAction,
  index: number,
  onChange: (index: number, field: string, value: unknown) => void,
  availableSounds: { id: string; name: string }[]
) {
  switch (action.type) {
    case "soundboard.play":
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <Label>Sound</Label>
            <Select
              value={action.soundId}
              onChange={(e) => onChange(index, "soundId", e.target.value)}
            >
              <option value="">Sound wählen…</option>
              {availableSounds.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Lautstärke (0-1)</Label>
            <Input
              type="number"
              step="0.1"
              min={0}
              max={1}
              value={action.volume ?? 1}
              onChange={(e) => onChange(index, "volume", parseFloat(e.target.value))}
            />
          </div>
        </div>
      );

    case "soundboard.stop":
      return (
        <div className="space-y-2">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={action.stopAll}
              onChange={(e) => onChange(index, "stopAll", e.target.checked)}
              className="rounded bg-surface border-border text-primary focus:ring-primary"
            />
            Alle Sounds stoppen
          </label>
          {!action.stopAll && (
            <div>
              <Label>Sound (optional)</Label>
              <Select
                value={action.soundId ?? ""}
                onChange={(e) => onChange(index, "soundId", e.target.value || undefined)}
              >
                <option value="">Alle Sounds stoppen</option>
                {availableSounds.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </Select>
            </div>
          )}
        </div>
      );

    case "homeassistant.call_service":
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>Domain</Label>
            <Input
              value={action.domain}
              onChange={(e) => onChange(index, "domain", e.target.value)}
              placeholder="z. B. light"
            />
          </div>
          <div>
            <Label>Service</Label>
            <Input
              value={action.service}
              onChange={(e) => onChange(index, "service", e.target.value)}
              placeholder="z. B. turn_on"
            />
          </div>
          <div>
            <Label>Entity ID (optional)</Label>
            <Input
              value={action.entityId ?? ""}
              onChange={(e) => onChange(index, "entityId", e.target.value || undefined)}
              placeholder="z. B. light.dnd_lampe"
            />
          </div>
          <div className="md:col-span-3">
            <Label>Zusätzliche Daten (JSON)</Label>
            <textarea
              value={JSON.stringify(action.data ?? {}, null, 2)}
              onChange={(e) => {
                try {
                  onChange(index, "data", JSON.parse(e.target.value));
                } catch {
                  // Ignore invalid JSON while typing
                }
              }}
              rows={4}
              className="w-full px-3 py-2 rounded bg-surface border border-border text-text font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              placeholder='{ "color_name": "red", "brightness_pct": 100 }'
            />
          </div>
        </div>
      );

    case "homeassistant.toggle":
      return (
        <div>
          <Label>Entity ID</Label>
          <Input
            value={action.entityId}
            onChange={(e) => onChange(index, "entityId", e.target.value)}
            placeholder="z. B. light.dnd_lampe"
          />
        </div>
      );

    case "http.request":
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <Label>URL</Label>
            <Input
              value={action.url}
              onChange={(e) => onChange(index, "url", e.target.value)}
              placeholder="https://api.example.com/webhook"
            />
          </div>
          <div>
            <Label>Methode</Label>
            <Select
              value={action.method}
              onChange={(e) => onChange(index, "method", e.target.value)}
            >
              <option value="GET">GET</option>
              <option value="POST">POST</option>
              <option value="PUT">PUT</option>
              <option value="DELETE">DELETE</option>
              <option value="PATCH">PATCH</option>
            </Select>
          </div>
          <div>
            <Label>Content-Type</Label>
            <Input
              value={action.headers?.["Content-Type"] ?? "application/json"}
              onChange={(e) => onChange(index, "headers", { ...action.headers, "Content-Type": e.target.value })}
              placeholder="application/json"
            />
          </div>
          <div className="md:col-span-3">
            <Label>Headers (JSON)</Label>
            <textarea
              value={JSON.stringify(action.headers ?? {}, null, 2)}
              onChange={(e) => {
                try {
                  onChange(index, "headers", JSON.parse(e.target.value));
                } catch {
                  // Ignore
                }
              }}
              rows={3}
              className="w-full px-3 py-2 rounded bg-surface border border-border text-text font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <Label>Body (JSON)</Label>
            <textarea
              value={JSON.stringify(action.body ?? {}, null, 2)}
              onChange={(e) => {
                try {
                  onChange(index, "body", JSON.parse(e.target.value));
                } catch {
                  // Ignore
                }
              }}
              rows={4}
              className="w-full px-3 py-2 rounded bg-surface border border-border text-text font-mono text-sm focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>
        </div>
      );

    default:
      return <div className="text-text-muted text-sm">Unbekannte Aktion</div>;
  }
}

function createDefaultAction(type: ActionType): EventAction {
  switch (type) {
    case "soundboard.play":
      return { type: "soundboard.play", soundId: "", volume: 1 };
    case "soundboard.stop":
      return { type: "soundboard.stop", stopAll: true };
    case "homeassistant.call_service":
      return { type: "homeassistant.call_service", domain: "", service: "" };
    case "homeassistant.toggle":
      return { type: "homeassistant.toggle", entityId: "" };
    case "http.request":
      return { type: "http.request", url: "", method: "POST", headers: { "Content-Type": "application/json" }, body: {} };
    default:
      return { type: "custom", code: "" };
  }
}