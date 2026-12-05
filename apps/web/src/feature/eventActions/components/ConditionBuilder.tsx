import React from "react";
import type { EventCondition } from "../types";
import { CONDITION_FIELDS, CONDITION_OPERATORS } from "../types";
import { Button } from "../../../component/ui/Button";
import { Input } from "../../../component/ui/Input";
import { Select } from "../../../component/ui/Select";
import { Label } from "../../../component/ui/Label";
import { Card } from "../../../component/ui/Card";

interface ConditionBuilderProps {
  conditions: EventCondition[];
  onChange: (conditions: EventCondition[]) => void;
  eventType?: string;
}

export function ConditionBuilder({ conditions, onChange, eventType }: ConditionBuilderProps) {
  const handleAddCondition = () => {
    const newCondition: EventCondition = {
      field: "combatant.type",
      operator: "equals",
      value: "player",
    };
    onChange([...conditions, newCondition]);
  };

  const handleRemoveCondition = (index: number) => {
    onChange(conditions.filter((_, i) => i !== index));
  };

  const handleConditionChange = (index: number, field: keyof EventCondition, value: unknown) => {
    const newConditions = [...conditions];
    newConditions[index] = { ...newConditions[index], [field]: value };
    onChange(newConditions);
  };

  const availableFields = eventType
    ? CONDITION_FIELDS.filter((f: typeof CONDITION_FIELDS[number]) => f.eventTypes.length === 0 || f.eventTypes.includes(eventType as any))
    : CONDITION_FIELDS;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Bedingungen ({conditions.length})</Label>
        <Button variant="secondary" size="sm" onClick={handleAddCondition}>
          + Bedingung hinzufügen
        </Button>
      </div>

      {conditions.length === 0 && (
        <div className="text-text-muted text-sm text-center py-4">
          Keine Bedingungen — die Aktion wird immer ausgeführt.
        </div>
      )}

      <div className="space-y-2">
        {conditions.map((condition, index) => (
          <Card key={index} variant="elevated" className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-text-muted">Bedingung {index + 1}</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleRemoveCondition(index)}
                className="text-red-400 hover:text-red-300"
                aria-label="Bedingung entfernen"
              >
                🗑️
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <Label>Feld</Label>
                <Select
                  value={condition.field}
                  onChange={(e) => handleConditionChange(index, "field", e.target.value)}
                >
                  {availableFields.map((f: typeof CONDITION_FIELDS[number]) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label>Operator</Label>
                <Select
                  value={condition.operator}
                  onChange={(e) => handleConditionChange(index, "operator", e.target.value)}
                >
              {CONDITION_OPERATORS.map((op: typeof CONDITION_OPERATORS[number]) => (
                    <option key={op.value} value={op.value}>
                      {op.label}
                    </option>
                  ))}
                </Select>
              </div>

              <div>
                <Label>Wert</Label>
                {condition.operator === "exists" || condition.operator === "not_exists" ? (
                  <Input disabled value="—" className="text-text-muted" />
                ) : (
                  <Input
                    value={(condition.value ?? "") as string}
                    onChange={(e) => handleConditionChange(index, "value", e.target.value)}
                    placeholder="Vergleichswert"
                  />
                )}
              </div>
            </div>

            <div className="text-[10px] text-text-muted font-mono">
              Vorschau: <code>{conditionToString(condition)}</code>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

function conditionToString(c: EventCondition): string {
  switch (c.operator) {
    case "exists":
      return `${c.field} existiert`;
    case "not_exists":
      return `${c.field} existiert nicht`;
    case "contains":
      return `${c.field} enthält "${c.value}"`;
    case "not_contains":
      return `${c.field} enthält nicht "${c.value}"`;
    default:
      return `${c.field} ${operatorToSymbol(c.operator)} ${JSON.stringify(c.value)}`;
  }
}

function operatorToSymbol(op: EventCondition["operator"]): string {
  switch (op) {
    case "equals":
      return "==";
    case "not_equals":
      return "!=";
    case "greater_than":
      return ">";
    case "less_than":
      return "<";
    default:
      return op;
  }
}