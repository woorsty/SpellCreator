import React, { useState } from "react";
import { useEventActionStore } from "../store/EventActionStore";
import { COMBAT_EVENTS } from "../types";
import type { EventActionRule } from "../types";
import { Card } from "../../../component/ui/Card";
import { Button } from "../../../component/ui/Button";
import { Badge } from "../../../component/ui/Badge";
import { Separator } from "../../../component/ui/Separator";
import { Dialog } from "../../../component/ui/Dialog";

const EVENT_LABELS: Record<string, string> = COMBAT_EVENTS.reduce((acc: Record<string, string>, evt: typeof COMBAT_EVENTS[number]) => {
  acc[evt.value] = evt.label;
  return acc;
}, {} as Record<string, string>);

export function RuleList() {
  const {
    rules,
    setEnabled: setRuleEnabled,
    deleteRule,
    duplicateRule,
    syncToAutomations,
    fetchRules,
  } = useEventActionStore();

  const [showHelp, setShowHelp] = useState(false);

  const handleToggle = (id: string, enabled: boolean) => {
    void setRuleEnabled(id, enabled);
  };

  const handleDuplicate = async (id: string) => {
    await duplicateRule(id);
  };

  const handleSync = async () => {
    await syncToAutomations();
    alert("Synchronisation abgeschlossen!");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold text-text dnd-gradient-text">
            Event-Aktionen
          </h1>
          <p className="text-text-muted text-sm mt-1">
            Konfiguriere visuelle Regeln: Wenn Event X passiert, führe Aktion Y aus.
            Regeln werden automatisch in JavaScript-Automationen umgewandelt.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={handleSync}>
            Mit Automationen synchronisieren
          </Button>
          <Button asChild className="ml-2">
            <a href="/combat/event-actions/new">
              + Event-Aktion
            </a>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowHelp(true)} title="Anleitung anzeigen">
            ❓ Hilfe
          </Button>
        </div>
      </div>

      <Dialog open={showHelp} onClose={() => setShowHelp(false)} title="Event-Aktionen – Anleitung">
        <div className="space-y-4 max-w-2xl">
          <div className="space-y-2">
            <h3 className="font-semibold text-text">Konzept</h3>
            <p className="text-sm text-text-muted">
              Event-Aktionen sind eine visuelle Alternative zu JavaScript-Automationen.
              Du definierst: <strong>Wann</strong> (Event) → <strong>Wenn</strong> (Bedingungen, optional) → <strong>Was</strong> (Aktionen).
              Beim Speichern werden sie automatisch in JavaScript-Automationen umgewandelt und im Hintergrund ausgeführt.
            </p>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">1. Event auswählen</h3>
            <p className="text-sm text-text-muted">
              Wähle aus 26 Combat-Events in 6 Kategorien:
            </p>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li><strong>Kampf:</strong> gestartet, beendet, pausiert, fortgesetzt</li>
              <li><strong>Runden:</strong> beginnt, endet</li>
              <li><strong>Züge:</strong> beginnt, endet</li>
              <li><strong>Kreaturen:</strong> hinzugefügt, entfernt, TP geändert, Schaden, Heilung, stirbt</li>
              <li><strong>Zustände:</strong> hinzugefügt, entfernt, abgelaufen, Konzentration</li>
              <li><strong>Begegnungen:</strong> geladen, gespeichert</li>
            </ul>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">2. Bedingungen definieren (optional)</h3>
            <p className="text-sm text-text-muted">
              Füge beliebig viele Bedingungen hinzu. Alle müssen erfüllt sein (UND-Verknüpfung).
              Die verfügbaren Felder passen sich dynamisch zum gewählten Event an.
            </p>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li>Felder: z. B. <code>combatant.type</code>, <code>combatant.hpPercent</code>, <code>condition.name</code>, <code>damage</code></li>
              <li>Operatoren: gleich, ungleich, enthält, größer/kleiner, existiert/nicht</li>
              <li>Beispiel: <code>combatant.type == "player" AND combatant.hpPercent &lt; 0.5</code></li>
            </ul>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">3. Aktionen hinzufügen</h3>
            <p className="text-sm text-text-muted">Folgende Aktionstypen stehen zur Verfügung:</p>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li><strong>Soundboard:</strong> Sound abspielen (aus Soundboard) / alle stoppen</li>
              <li><strong>Home Assistant:</strong> Service aufrufen (z. B. <code>light.turn_on</code> mit Farbe, Helligkeit) / Entity togglen</li>
              <li><strong>HTTP Request:</strong> Beliebige Webhooks/API-Calls (GET/POST/PUT/DELETE/PATCH) mit Headern & JSON-Body</li>
            </ul>
            <p className="text-sm text-text-muted">
              Mehrere Aktionen werden nacheinander ausgeführt (Reihenfolge per ▲/▼ verschiebbar).
            </p>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">4. Berechtigungen</h3>
            <p className="text-sm text-text-muted">
              Jede Regel benötigt die passenden Berechtigungen für ihre Aktionen:
            </p>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li><code>audio:play</code> — für Soundboard-Aktionen</li>
              <li><code>homeassistant:call</code> — für Home Assistant Service-Aufrufe</li>
              <li><code>http:request</code> — für HTTP Requests</li>
            </ul>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">5. Synchronisation</h3>
            <p className="text-sm text-text-muted">
              Nach dem Erstellen/Bearbeiten von Regeln: Button <strong>"Mit Automationen synchronisieren"</strong> klicken.
              Das erstellt/aktualisiert die entsprechenden JavaScript-Automationen im Hintergrund.
              Nur <strong>aktivierte</strong> Regeln werden synchronisiert.
            </p>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Quick-Start Vorlagen</h3>
            <p className="text-sm text-text-muted">
              Im Editor gibt es Buttons für häufige Szenarien:
            </p>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li><strong>Sound bei Zustand:</strong> Spielt Sound, wenn Bedingung "Vergiftet" hinzugefügt wird</li>
              <li><strong>Lampe bei Spielerzug:</strong> Schaltet Lampe grün/rot basierend auf TP des Spielers</li>
              <li><strong>Webhook bei Tod:</strong> Sendet POST-Request wenn Monster stirbt</li>
            </ul>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <h3 className="font-semibold text-text">Tipps</h3>
            <ul className="text-sm text-text-muted list-disc list-inside space-y-1">
              <li>Regeln können dupliziert werden (📋-Icon) und dann angepasst werden</li>
              <li>Deaktivierte Regeln werden nicht synchronisiert und feuern nicht</li>
              <li>Trigger-Zähler zeigt an, wie oft eine Regel schon ausgelöst wurde</li>
              <li>Bei Fehlern: Browser-Konsole (F12) prüfen — Automation-Fehler werden dort geloggt</li>
            </ul>
          </div>
        </div>
      </Dialog>

      {rules.length === 0 && (
        <Card variant="elevated" className="text-center py-16">
          <div className="text-4xl mb-4 text-text-muted">⚡</div>
          <h3 className="text-lg font-medium text-text mb-2">Noch keine Event-Aktionen</h3>
          <p className="text-text-muted text-sm max-w-xs mx-auto mb-4">
            Erstelle deine erste Event-Aktion, um auf Kampf-Events zu reagieren.
          </p>
          <Button asChild>
            <a href="/combat/event-actions/new">Erste Event-Aktion erstellen</a>
          </Button>
        </Card>
      )}

      <Separator />

      <div className="space-y-2">
        {rules.map((rule: EventActionRule) => (
          <Card
            key={rule.id}
            variant="elevated"
            className="cursor-pointer group hover:border-primary/50 transition-all duration-200"
            onClick={() => window.location.href = `/combat/event-actions/${rule.id}`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <h3 className="font-serif font-semibold text-text group-hover:text-primary">
                  {rule.name}
                </h3>
                <Badge
                  variant={rule.enabled ? "success" : "default"}
                  className="px-2 py-0.5 text-[10px]"
                >
                  {rule.enabled ? "Aktiv" : "Inaktiv"}
                </Badge>
                {rule.triggerCount > 0 && (
                  <Badge variant="info" className="px-2 py-0.5 text-[10px]">
                    {rule.triggerCount}x ausgelöst
                  </Badge>
                )}
              </div>
              <span className="text-xs text-text-muted truncate max-w-xs">
                {EVENT_LABELS[rule.event] ?? rule.event}
              </span>
            </div>
            {rule.description && (
              <p className="text-sm text-text-muted mb-3">{rule.description}</p>
            )}
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>{rule.actions.length} Aktion(en)</span>
              <div className="flex gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleToggle(rule.id, !rule.enabled);
                  }}
                  className="p-1.5 rounded text-text-muted hover:text-white hover:bg-surface-2 transition-colors"
                  title={rule.enabled ? "Deaktivieren" : "Aktivieren"}
                >
                  {rule.enabled ? "🔕" : "🔔"}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDuplicate(rule.id);
                  }}
                  className="p-1.5 text-text-muted hover:text-primary transition-colors"
                  title="Duplizieren"
                >
                  📋
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm("Event-Aktion wirklich löschen?")) {
                      void deleteRule(rule.id);
                    }
                  }}
                  className="p-1.5 text-text-muted hover:text-red-400 transition-colors"
                  title="Löschen"
                >
                  🗑️
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}