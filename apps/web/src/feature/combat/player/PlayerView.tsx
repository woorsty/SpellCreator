import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import type { CombatState } from "@repo/domain";
import { CombatApi } from "../../../api/combat-api";
import { PlayerCombatantCard } from "./PlayerCombatantCard";
import { Card } from "../../../component/ui/Card";
import { Badge } from "../../../component/ui/Badge";

const POLL_INTERVAL_MS = 1000;

export function PlayerView() {
  const { combatId } = useParams<{ combatId: string }>();
  const [combat, setCombat] = useState<CombatState | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!combatId) return;
    let active = true;
    const load = async () => {
      try {
        const current = await CombatApi.getCombat(combatId);
        if (active) {
          setCombat(current);
          setError(null);
        }
      } catch (err) {
        if (active) setError((err as Error).message || "Kampf nicht gefunden");
      }
    };
    void load();
    const interval = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [combatId]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-text">
        <p className="text-text-muted">{error}</p>
      </div>
    );
  }

  if (!combat) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface text-text">
        <p className="text-text-muted">Lade Kampf…</p>
      </div>
    );
  }

  const allSorted = [...(combat.combatants ?? [])].sort(
    (a, b) => b.initiative - a.initiative || b.turnOrder - a.turnOrder,
  );
  const active = allSorted[combat.currentTurnIndex ?? 0];
  const sorted = allSorted.filter((c) => !c.hidden);

  const statusConfig: Record<string, { label: string; color: string }> = {
    preparing: { label: "Vorbereitung", color: "text-primary" },
    active: { label: "Aktiv", color: "text-success animate-glow" },
    paused: { label: "Pausiert", color: "text-warning" },
  };
  const status = statusConfig[combat.status] ?? statusConfig.preparing;

  return (
    <div className="absolute inset-0 flex flex-col overflow-hidden bg-surface">
      <Card variant="elevated" className="shrink-0">
        <div className="flex items-center justify-between gap-4 p-3">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-serif font-bold text-text">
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
              className="px-2 py-0.5 text-xs font-bold"
            >
              {status.label}
            </Badge>
            <span className="text-text-muted text-sm font-serif">
              Runde {combat.round}
            </span>
          </div>
          <span className="text-xs text-text-muted">Spieler-Ansicht</span>
        </div>
      </Card>

      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {sorted.length === 0 && (
          <div className="py-10 text-center text-text-muted text-sm">
            Keine Kreaturen im Kampf.
          </div>
        )}
        {sorted.map((c) => (
          <PlayerCombatantCard
            key={c.id}
            combatant={c}
            isActive={c.id === active?.id}
            isDead={c.isDead}
          />
        ))}
      </div>
    </div>
  );
}