import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { EventActionRuleDraft, CombatEventType, EventActionRule, AutomationPermission } from "../types";
import { COMBAT_EVENTS } from "../types";
import { useEventActionStore } from "../store/EventActionStore";
import { EventSelector } from "./EventSelector";
import { ActionBuilder } from "./ActionBuilder";
import { ConditionBuilder } from "./ConditionBuilder";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Textarea } from "../../../component/ui/Textarea";
import { Label } from "../../../component/ui/Label";
import { Card } from "../../../component/ui/Card";
import { Badge } from "../../../component/ui/Badge";
import { Separator } from "../../../component/ui/Separator";

export function RuleEditor() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const {
    rules,
    createRule,
    updateRule,
    setEnabled: setRuleEnabled,
    fetchRules,
  } = useEventActionStore();

  const isNew = !id;
  const existing = rules.find((r: EventActionRule) => r.id === id);

  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [event, setEvent] = useState<CombatEventType>(existing?.event ?? "combat.turn.started");
  const [conditions, setConditions] = useState(existing?.conditions ?? []);
  const [actions, setActions] = useState(existing?.actions ?? []);
  const [permissions, setPermissions] = useState(existing?.permissions ?? []);
  const [enabled, setEnabledLocal] = useState(existing?.enabled ?? false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name ist erforderlich");
      return;
    }
    if (actions.length === 0) {
      setError("Mindestens eine Aktion ist erforderlich");
      return;
    }

    const draft: EventActionRuleDraft = {
      name: name.trim(),
      description: description.trim() || undefined,
      event,
      conditions,
      actions,
      permissions,
    };

    try {
      if (isNew) {
        await createRule(draft);
      } else if (existing) {
        await updateRule(existing.id, draft);
      }
      navigate("/combat/event-actions");
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const togglePermission = (p: string) => {
    setPermissions((prev: AutomationPermission[]) =>
      prev.includes(p as AutomationPermission)
        ? prev.filter((x: AutomationPermission) => x !== p)
        : [...prev, p as AutomationPermission]
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" asChild>
            <a href="/combat/event-actions">← Zurück zu Event-Aktionen</a>
          </Button>
          <h1 className="text-2xl font-serif font-bold text-text ml-2">
            {isNew ? "Neue Event-Aktion" : "Event-Aktion bearbeiten"}
          </h1>
        </div>
        <Button onClick={handleSave} disabled={false}>
          {isNew ? "Erstellen" : "Speichern"}
        </Button>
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
              placeholder="z. B. Lampe rot bei Spielerzug"
            />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs text-text-muted">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(e) => setEnabledLocal(e.target.checked)}
                className="rounded bg-surface border-border text-primary focus:ring-primary"
              />
              Aktiviert
            </label>
          </div>
        </div>

        <div>
          <Label>Beschreibung</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Was bewirkt diese Event-Aktion?"
          />
        </div>

        <div>
          <Label>Auslösendes Event</Label>
          <EventSelector value={event} onChange={setEvent} />
        </div>

        <ConditionBuilder
          conditions={conditions}
          onChange={setConditions}
          eventType={event}
        />

        <ActionBuilder
          actions={actions}
          onChange={setActions}
        />

        <div>
          <Label className="flex items-center justify-between">
            Berechtigungen
            <Badge variant="info" className="text-[10px] px-2 py-1">
              {permissions.length} gewählt
            </Badge>
          </Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {[
              "homeassistant:call",
              "homeassistant:read",
              "audio:play",
              "http:request",
              "websocket:connect",
              "file:read",
              "file:write",
            ].map((key: string) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => togglePermission(key)}
                  className={`text-left px-3 py-2 rounded text-xs border transition-colors ${
                    permissions.includes(key as AutomationPermission)
                      ? "bg-primary/10 text-primary border-primary/50"
                      : "bg-transparent text-text-muted border-border hover:border-text-muted/50"
                  }`}
                >
                  {key}
                </button>
              ))}
          </div>
        </div>

        <Separator />
        <div className="pt-2">
          <p className="text-[10px] text-text-muted mb-2 uppercase tracking-wider font-medium">
            Quick-Start Vorlagen
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setName("Sound bei Zustand");
                setDescription("Spielt einen Sound, wenn eine Kreatur einen Zustand erhält");
                setEvent("condition.applied");
                setConditions([{ field: "condition.name", operator: "equals", value: "Vergiftet" }]);
                setActions([{ type: "soundboard.play", soundId: "", volume: 0.8 }]);
                setPermissions(["audio:play"]);
              }}
              className="text-xs text-primary hover:text-primary/80 underline px-3 py-1 border border-primary/30 rounded"
            >
              Sound bei Zustand
            </button>
            <button
              type="button"
              onClick={() => {
                setName("Lampe bei Spielerzug");
                setDescription("Schaltet Lampe basierend auf TP des Spielers");
                setEvent("combat.turn.started");
                setConditions([{ field: "combatant.type", operator: "equals", value: "player" }]);
                setActions([
                  { type: "homeassistant.call_service", domain: "light", service: "turn_on", entityId: "light.dnd_lampe", data: { color_name: "green" } },
                ]);
                setPermissions(["homeassistant:call"]);
              }}
              className="text-xs text-primary hover:text-primary/80 underline px-3 py-1 border border-primary/30 rounded"
            >
              Lampe bei Spielerzug
            </button>
            <button
              type="button"
              onClick={() => {
                setName("Webhook bei Kreatur-Tod");
                setDescription("Sendet HTTP Request wenn Kreatur stirbt");
                setEvent("combatant.died");
                setConditions([{ field: "combatant.type", operator: "equals", value: "monster" }]);
                setActions([
                  { type: "http.request", url: "https://hooks.example.com/death", method: "POST", headers: { "Content-Type": "application/json" }, body: { name: "event.combatant.name" } },
                ]);
                setPermissions(["http:request"]);
              }}
              className="text-xs text-primary hover:text-primary/80 underline px-3 py-1 border border-primary/30 rounded"
            >
              Webhook bei Tod
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}