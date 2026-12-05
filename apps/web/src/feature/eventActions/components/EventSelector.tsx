import React from "react";
import type { CombatEventType } from "@repo/domain";
import { COMBAT_EVENTS } from "../types";

interface EventSelectorProps {
  value: CombatEventType;
  onChange: (event: CombatEventType) => void;
  disabled?: boolean;
}

export function EventSelector({ value, onChange, disabled }: EventSelectorProps) {
  const grouped = COMBAT_EVENTS.reduce<Record<string, typeof COMBAT_EVENTS>>(
    (acc: Record<string, typeof COMBAT_EVENTS>, evt: typeof COMBAT_EVENTS[number]) => {
      if (!acc[evt.category]) acc[evt.category] = [];
      acc[evt.category].push(evt);
      return acc;
    },
    {}
  );

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as CombatEventType)}
      disabled={disabled}
      className="w-full px-3 py-2 rounded bg-surface border border-border text-text focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
    >
      {Object.entries(grouped).map(([category, events]) => (
        <optgroup key={category} label={category}>
          {events.map((evt: typeof COMBAT_EVENTS[number]) => (
            <option key={evt.value} value={evt.value}>
              {evt.label}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}