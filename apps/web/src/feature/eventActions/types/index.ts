import type {
  CombatEventType as DomainCombatEventType,
  AutomationPermission as DomainAutomationPermission,
  Combatant,
  ActionEntry,
} from "@repo/domain";

export type CombatEventType = DomainCombatEventType;
export type AutomationPermission = DomainAutomationPermission;

export type ActionType =
  | "soundboard.play"
  | "soundboard.stop"
  | "homeassistant.call_service"
  | "homeassistant.toggle"
  | "http.request"
  | "custom";

export interface SoundboardPlayAction {
  type: "soundboard.play";
  soundId: string;
  sceneId?: string;
  volume?: number;
}

export interface SoundboardStopAction {
  type: "soundboard.stop";
  soundId?: string;
  sceneId?: string;
  stopAll?: boolean;
}

export interface HomeAssistantCallServiceAction {
  type: "homeassistant.call_service";
  domain: string;
  service: string;
  entityId?: string;
  data?: Record<string, unknown>;
}

export interface HomeAssistantToggleAction {
  type: "homeassistant.toggle";
  entityId: string;
}

export interface HttpRequestAction {
  type: "http.request";
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  body?: Record<string, unknown>;
}

export interface CustomAction {
  type: "custom";
  code: string;
}

export type EventAction =
  | SoundboardPlayAction
  | SoundboardStopAction
  | HomeAssistantCallServiceAction
  | HomeAssistantToggleAction
  | HttpRequestAction
  | CustomAction;

export interface EventCondition {
  field: string;
  operator:
    | "equals"
    | "not_equals"
    | "contains"
    | "not_contains"
    | "greater_than"
    | "less_than"
    | "exists"
    | "not_exists";
  value?: unknown;
}

export interface EventActionRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  event: CombatEventType;
  conditions: EventCondition[];
  actions: EventAction[];
  permissions: AutomationPermission[];
  createdAt: string;
  updatedAt: string;
  lastTriggeredAt?: string;
  triggerCount: number;
}

export interface EventActionRuleDraft {
  name: string;
  description?: string;
  event: CombatEventType;
  conditions: EventCondition[];
  actions: EventAction[];
  permissions: AutomationPermission[];
}

export const COMBAT_EVENTS: { value: CombatEventType; label: string; category: string }[] = [
  // Combat lifecycle
  { value: "combat.started", label: "Kampf startet", category: "Kampf" },
  { value: "combat.ended", label: "Kampf endet", category: "Kampf" },
  { value: "combat.paused", label: "Kampf pausiert", category: "Kampf" },
  { value: "combat.resumed", label: "Kampf fortgesetzt", category: "Kampf" },

  // Round events
  { value: "combat.round.started", label: "Runde beginnt", category: "Runden" },
  { value: "combat.round.ended", label: "Runde endet", category: "Runden" },

  // Turn events
  { value: "combat.turn.started", label: "Zug beginnt", category: "Züge" },
  { value: "combat.turn.ended", label: "Zug endet", category: "Züge" },

  // Combatant events
  { value: "combatant.added", label: "Kreatur hinzugefügt", category: "Kreaturen" },
  { value: "combatant.removed", label: "Kreatur entfernt", category: "Kreaturen" },
  { value: "combatant.hp.changed", label: "TP verändert", category: "Kreaturen" },
  { value: "combatant.damaged", label: "Schaden erlitten", category: "Kreaturen" },
  { value: "combatant.healed", label: "Heilung erhalten", category: "Kreaturen" },
  { value: "combatant.died", label: "Kreatur stirbt", category: "Kreaturen" },

  // Condition events
  { value: "condition.applied", label: "Zustand hinzugefügt", category: "Zustände" },
  { value: "condition.removed", label: "Zustand entfernt", category: "Zustände" },
  { value: "condition.expired", label: "Zustand abgelaufen", category: "Zustände" },
  { value: "concentration.started", label: "Konzentration begonnen", category: "Zustände" },
  { value: "concentration.ended", label: "Konzentration beendet", category: "Zustände" },

  // Encounter events
  { value: "encounter.loaded", label: "Begegnung geladen", category: "Begegnungen" },
  { value: "encounter.saved", label: "Begegnung gespeichert", category: "Begegnungen" },
];

export const ACTION_TYPE_OPTIONS: { value: ActionType; label: string; description: string }[] = [
  {
    value: "soundboard.play",
    label: "Soundboard: Sound abspielen",
    description: "Spielt einen Sound aus dem Soundboard ab",
  },
  {
    value: "soundboard.stop",
    label: "Soundboard: Sound stoppen",
    description: "Stoppt einen laufenden Sound oder alle Sounds",
  },
  {
    value: "homeassistant.call_service",
    label: "Home Assistant: Dienst aufrufen",
    description: "Ruft einen Home Assistant Service auf (z. B. light.turn_on)",
  },
  {
    value: "homeassistant.toggle",
    label: "Home Assistant: Entity umschalten",
    description: "Schaltet eine Home Assistant Entity an/aus",
  },
  {
    value: "http.request",
    label: "HTTP Request",
    description: "Sendet einen HTTP Request an eine beliebige URL",
  },
];

export const CONDITION_OPERATORS: { value: EventCondition["operator"]; label: string }[] = [
  { value: "equals", label: "ist gleich" },
  { value: "not_equals", label: "ist nicht gleich" },
  { value: "contains", label: "enthält" },
  { value: "not_contains", label: "enthält nicht" },
  { value: "greater_than", label: "größer als" },
  { value: "less_than", label: "kleiner als" },
  { value: "exists", label: "existiert" },
  { value: "not_exists", label: "existiert nicht" },
];

export const CONDITION_FIELDS: { value: string; label: string; eventTypes: CombatEventType[] }[] = [
  // General fields
  { value: "combat.id", label: "Kampf-ID", eventTypes: [] },
  { value: "combat.round", label: "Runde", eventTypes: [] },

  // Combatant fields
  { value: "combatant.id", label: "Kreatur-ID", eventTypes: ["combatant.added", "combatant.removed", "combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died", "combat.turn.started", "combat.turn.ended"] },
  { value: "combatant.name", label: "Kreatur-Name", eventTypes: ["combatant.added", "combatant.removed", "combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died", "combat.turn.started", "combat.turn.ended"] },
  { value: "combatant.type", label: "Kreatur-Typ (player/monster/npc)", eventTypes: ["combatant.added", "combatant.removed", "combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died", "combat.turn.started", "combat.turn.ended"] },
  { value: "combatant.hp", label: "Aktuelle TP", eventTypes: ["combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died"] },
  { value: "combatant.maxHp", label: "Maximale TP", eventTypes: ["combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died"] },
  { value: "combatant.hpPercent", label: "TP in %", eventTypes: ["combatant.hp.changed", "combatant.damaged", "combatant.healed", "combatant.died"] },

  // Damage/Healing specific
  { value: "damage", label: "Schadensmenge", eventTypes: ["combatant.damaged"] },
  { value: "healing", label: "Heilungsmenge", eventTypes: ["combatant.healed"] },
  { value: "source", label: "Quelle", eventTypes: ["combatant.damaged", "combatant.healed"] },

  // Condition fields
  { value: "condition.id", label: "Zustand-ID", eventTypes: ["condition.applied", "condition.removed", "condition.expired"] },
  { value: "condition.name", label: "Zustand-Name", eventTypes: ["condition.applied", "condition.removed", "condition.expired"] },
  { value: "condition.rounds", label: "Zustand-Dauer (Runden)", eventTypes: ["condition.applied", "condition.removed", "condition.expired"] },
];

// ---------------------------------------------------------------------------
// Action-triggered events (click on actions / bonus actions / legendary actions)
// ---------------------------------------------------------------------------

export type ActionTargetType = "action" | "bonusAction" | "legendaryAction";

export const ACTION_TARGET_LABELS: Record<ActionTargetType, string> = {
  action: "Aktion",
  bonusAction: "Bonusaktion",
  legendaryAction: "Legendarische Aktion",
};

/** Context available when an action is clicked in the combat manager. */
export interface ActionContext {
  combatant: Combatant;
  action: ActionEntry;
  actionType: ActionTargetType;
}

/**
 * An event rule triggered by clicking a specific action.
 *
 * - `actions` (what happens) is defined in the Event Manager.
 * - `condition` (when it fires) is set by the Combat Manager and is intentionally
 *   NOT exposed in the Event Manager UI.
 */
export interface ActionEventRule {
  id: string;
  name: string;
  enabled: boolean;
  actionType: ActionTargetType;
  actionName: string;
  /** Optional: scope to a single combatant. If omitted, matches any combatant. */
  combatantId?: string;
  /** Effects that run when the action is clicked and the condition holds. */
  actions: EventAction[];
  /** JavaScript expression evaluated against ActionContext. Set by Combat Manager. */
  condition?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ActionEventRuleDraft {
  name: string;
  actionType: ActionTargetType;
  actionName: string;
  combatantId?: string;
  actions: EventAction[];
}