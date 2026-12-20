import type { ActionEventRule, ActionTargetType, EventAction } from "../types";

export const ACTION_EVENT_EXPORT_FORMAT = "spellcreator-action-events";
export const ACTION_EVENT_EXPORT_VERSION = 1;

export interface ActionEventExportFile {
  format: typeof ACTION_EVENT_EXPORT_FORMAT;
  version: number;
  exportedAt: string;
  rules: ActionEventRule[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isActionTargetType(value: unknown): value is ActionTargetType {
  return (
    value === "action" ||
    value === "bonusAction" ||
    value === "legendaryAction"
  );
}

function isHttpMethod(
  value: unknown,
): value is "GET" | "POST" | "PUT" | "DELETE" | "PATCH" {
  return (
    value === "GET" ||
    value === "POST" ||
    value === "PUT" ||
    value === "DELETE" ||
    value === "PATCH"
  );
}

function isEventAction(value: unknown): value is EventAction {
  if (!isRecord(value)) return false;

  switch (value.type) {
    case "soundboard.play":
      return (
        typeof value.soundId === "string" &&
        (value.volume === undefined ||
          (typeof value.volume === "number" && Number.isFinite(value.volume)))
      );
    case "soundboard.stop":
      return (
        (value.stopAll === undefined || typeof value.stopAll === "boolean") &&
        (value.soundId === undefined || typeof value.soundId === "string") &&
        (value.sceneId === undefined || typeof value.sceneId === "string")
      );
    case "homeassistant.call_service":
      return (
        typeof value.domain === "string" &&
        typeof value.service === "string" &&
        (value.entityId === undefined || typeof value.entityId === "string") &&
        (value.data === undefined || isRecord(value.data))
      );
    case "homeassistant.toggle":
      return typeof value.entityId === "string";
    case "http.request":
      return (
        typeof value.url === "string" &&
        isHttpMethod(value.method) &&
        (value.headers === undefined || isRecord(value.headers)) &&
        (value.body === undefined || isRecord(value.body))
      );
    case "custom":
      return typeof value.code === "string";
    default:
      return false;
  }
}

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `rule-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeActionEventRule(
  raw: unknown,
  index: number,
): ActionEventRule {
  const label = `Event #${index + 1}`;

  if (!isRecord(raw)) {
    throw new Error(`${label} ist kein Objekt.`);
  }
  if (!isNonEmptyString(raw.name)) {
    throw new Error(`${label} hat keinen Namen.`);
  }
  if (!isActionTargetType(raw.actionType)) {
    throw new Error(`${label} hat einen ungültigen Aktionstyp.`);
  }
  if (!isNonEmptyString(raw.actionName)) {
    throw new Error(`${label} hat keinen Aktionsnamen.`);
  }
  if (!Array.isArray(raw.actions) || !raw.actions.every(isEventAction)) {
    throw new Error(`${label} enthält ungültige Folgeschritte.`);
  }
  if (raw.enabled !== undefined && typeof raw.enabled !== "boolean") {
    throw new Error(`${label} hat einen ungültigen Aktiv-/Inaktiv-Wert.`);
  }
  if (
    raw.condition !== undefined &&
    raw.condition !== null &&
    typeof raw.condition !== "string"
  ) {
    throw new Error(`${label} hat eine ungültige Bedingung.`);
  }
  if (
    raw.combatantId !== undefined &&
    raw.combatantId !== null &&
    typeof raw.combatantId !== "string"
  ) {
    throw new Error(`${label} hat eine ungültige Kreatur-Bindung.`);
  }
  if (
    raw.createdAt !== undefined &&
    raw.createdAt !== null &&
    typeof raw.createdAt !== "string"
  ) {
    throw new Error(`${label} hat einen ungültigen Zeitstempel.`);
  }
  if (
    raw.updatedAt !== undefined &&
    raw.updatedAt !== null &&
    typeof raw.updatedAt !== "string"
  ) {
    throw new Error(`${label} hat einen ungültigen Zeitstempel.`);
  }

  const now = new Date().toISOString();
  const id = isNonEmptyString(raw.id) ? raw.id : createId();
  const combatantId = isNonEmptyString(raw.combatantId)
    ? raw.combatantId
    : undefined;
  const condition = typeof raw.condition === "string" ? raw.condition : undefined;

  return {
    id,
    name: raw.name,
    enabled: raw.enabled ?? true,
    actionType: raw.actionType,
    actionName: raw.actionName,
    combatantId,
    actions: raw.actions as EventAction[],
    condition,
    createdAt: isNonEmptyString(raw.createdAt) ? raw.createdAt : now,
    updatedAt: isNonEmptyString(raw.updatedAt) ? raw.updatedAt : now,
  };
}

export function createActionEventExport(
  rules: ActionEventRule[],
): ActionEventExportFile {
  return {
    format: ACTION_EVENT_EXPORT_FORMAT,
    version: ACTION_EVENT_EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    rules,
  };
}

export function serializeActionEvents(rules: ActionEventRule[]): string {
  return JSON.stringify(createActionEventExport(rules), null, 2);
}

export function parseActionEventsFile(text: string): ActionEventRule[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("Die Datei ist kein gültiges JSON.");
  }

  let rawRules: unknown[];

  if (Array.isArray(parsed)) {
    rawRules = parsed;
  } else if (isRecord(parsed)) {
    if (
      parsed.format !== undefined &&
      parsed.format !== ACTION_EVENT_EXPORT_FORMAT
    ) {
      throw new Error("Die Datei gehört zu einem unbekannten Format.");
    }
    if (
      parsed.version !== undefined &&
      (typeof parsed.version !== "number" ||
        parsed.version > ACTION_EVENT_EXPORT_VERSION)
    ) {
      throw new Error(
        "Die Datei verwendet eine neuere Version als unterstützt.",
      );
    }
    if (!Array.isArray(parsed.rules)) {
      throw new Error("Die Datei enthält keine Event-Liste.");
    }
    rawRules = parsed.rules;
  } else {
    throw new Error("Die Datei enthält keine gültige Event-Liste.");
  }

  if (rawRules.length === 0) {
    throw new Error("Die Datei enthält keine Aktions-Events.");
  }

  const seenIds = new Set<string>();

  return rawRules.map((raw, index) => {
    const rule = normalizeActionEventRule(raw, index);
    if (seenIds.has(rule.id)) {
      rule.id = createId();
    }
    seenIds.add(rule.id);
    return rule;
  });
}

export function mergeActionEventRules(
  current: ActionEventRule[],
  incoming: ActionEventRule[],
): ActionEventRule[] {
  const byId = new Map(current.map((rule) => [rule.id, rule]));
  for (const rule of incoming) {
    byId.set(rule.id, rule);
  }
  return [...byId.values()];
}