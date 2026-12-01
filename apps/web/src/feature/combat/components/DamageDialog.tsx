import React, { useEffect, useState } from "react";
import type { Combatant } from "@repo/domain";
import { Dialog } from "../../../component/ui/Dialog";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Select } from "../../../component/ui/Select";

type DamageDialogProps = {
  open: boolean;
  onClose: () => void;
  combatants: Combatant[];
  defaultTargetId?: string;
  onApply: (targetId: string, delta: number) => void | Promise<void>;
};

export function DamageDialog({
  open,
  onClose,
  combatants,
  defaultTargetId,
  onApply,
}: DamageDialogProps) {
  const [amount, setAmount] = useState(0);
  const [targetId, setTargetId] = useState(defaultTargetId ?? "");

  useEffect(() => {
    if (open) {
      setAmount(0);
      setTargetId(defaultTargetId ?? combatants[0]?.id ?? "");
    }
  }, [open, defaultTargetId, combatants]);

  const apply = async (delta: number) => {
    if (!targetId || amount <= 0) return;
    await onApply(targetId, delta);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} title="Schaden / Heilung">
      <div className="space-y-4">
        <Select
          label="Ziel"
          value={targetId}
          onChange={(e) => setTargetId(e.target.value)}
        >
          {combatants.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>

        <div className="space-y-1">
          <label className="block text-xs font-medium text-text-muted uppercase tracking-wider">
            Betrag
          </label>
          <Input
            type="number"
            value={amount}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value)))}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void apply(e.shiftKey ? amount : -amount);
              }
            }}
            autoFocus
            className="w-24 text-center"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-border">
          <Button type="button" variant="secondary" onClick={onClose}>
            Abbrechen
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => apply(amount)}
            disabled={!targetId || amount <= 0}
            aria-label="Heilung anwenden"
          >
            + Heilung
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={() => apply(-amount)}
            disabled={!targetId || amount <= 0}
            aria-label="Schaden zufügen"
          >
            − Schaden
          </Button>
        </div>
      </div>
    </Dialog>
  );
}