import type { Combatant } from "@repo/domain";

export type HpStatus = {
  label: string;
  color: string;
};

type HpFields = Pick<Combatant, "hp" | "maxHp" | "tempHp" | "isDead">;

/**
 * Maps numeric hit points to a coarse, player-friendly status so players do
 * not see exact HP values.
 */
export function getHpStatus(combatant: HpFields): HpStatus {
  if (combatant.isDead || combatant.hp <= 0) {
    return { label: "Bewusstlos", color: "text-red-500" };
  }
  const max = combatant.maxHp > 0 ? combatant.maxHp : 1;
  const ratio = combatant.hp / max;
  if (ratio > 0.75) return { label: "Gesund", color: "text-success" };
  if (ratio > 0.5) return { label: "Leicht verletzt", color: "text-primary" };
  if (ratio > 0.25) return { label: "Verletzt", color: "text-warning" };
  return { label: "Schwer verletzt", color: "text-red-500" };
}