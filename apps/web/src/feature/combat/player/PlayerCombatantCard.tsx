import React from "react";
import type { Combatant } from "@repo/domain";
import { HPBar } from "../components/HPBar";
import { Badge } from "../../../component/ui/Badge";
import { getHpStatus } from "../utils/hpStatus";

type PlayerCombatantCardProps = {
  combatant: Combatant;
  isActive: boolean;
  isDead: boolean;
};

export function PlayerCombatantCard({
  combatant,
  isActive,
  isDead,
}: PlayerCombatantCardProps) {
  const status = getHpStatus(combatant);

  return (
    <div
      className={`rounded-xl border p-4 flex items-center gap-4 transition-all duration-300 ${
        isActive
          ? "bg-surface-2 border-primary ring-1 ring-primary shadow-[0_0_20px_rgba(139,92,246,0.25)] animate-glow"
          : "bg-surface border-border"
      } ${isDead ? "border-danger/50" : ""}`}
    >
      <div
        className={`w-10 h-10 rounded-full flex items-center justify-center font-serif font-bold text-xl border ${
          isActive
            ? "bg-primary text-white border-primary"
            : "bg-surface-2 text-text-muted border-border"
        }`}
      >
        {combatant.initiative}
      </div>

      {(combatant.portraitUrl || combatant.imageUrl) && (
        <img
          src={combatant.portraitUrl || combatant.imageUrl}
          alt={combatant.name}
          className="w-10 h-10 rounded-lg object-cover shrink-0 border border-border"
        />
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2 mb-1">
          <h3
            className={`text-base font-serif font-semibold truncate ${
              isActive ? "text-primary" : "text-text"
            }`}
          >
            {combatant.name}
          </h3>
          <Badge
            variant={
              combatant.type === "player"
                ? "primary"
                : combatant.type === "monster"
                  ? "danger"
                  : "default"
            }
          >
            {combatant.type === "player"
              ? "Spieler"
              : combatant.type === "monster"
                ? "Monster"
                : "NSC"}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-xs text-text-muted mb-2">
          {combatant.initiativeRoll !== undefined && (
            <span className="flex items-center gap-1">
              <span className="text-[10px]">🎯</span> W20 {combatant.initiativeRoll}
            </span>
          )}
        </div>

        <HPBar
          hp={combatant.hp}
          maxHp={combatant.maxHp}
          tempHp={combatant.tempHp}
        />
        <div className="flex items-baseline gap-2 mt-1">
          <span className={`text-sm font-medium ${status.color}`}>
            {status.label}
          </span>
          {combatant.tempHp > 0 && (
            <span className="text-xs text-primary">
              +{combatant.tempHp} temporär
            </span>
          )}
          {isDead && <span className="text-xs text-danger">💀 TOT</span>}
        </div>

        {(combatant.conditions ?? []).filter((c) => !c.hidden).length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2.5">
            {combatant.conditions
              .filter((c) => !c.hidden)
              .map((c) => (
              <span
                key={c.id}
                className="text-xs px-2 py-0.5 rounded bg-surface-2 text-text-muted"
              >
                {c.name}
                {c.rounds !== undefined ? ` (${c.rounds} Runden)` : ""}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}