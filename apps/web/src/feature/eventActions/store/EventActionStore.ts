import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { EventActionRule, EventActionRuleDraft, CombatEventType } from "../types";
import { AutomationApi } from "../../../api/automation-api";
import type { Automation } from "@repo/domain";

const STORAGE_KEY = "spellcreator-eventactions";
const STORAGE_VERSION = 1;

function generateId(): string {
  return `ea-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

function ruleToAutomation(rule: EventActionRule): Omit<Automation, "id" | "createdAt" | "updatedAt" | "lastRun" | "lastStatus" | "lastError"> {
  const conditionsCode = rule.conditions
    .map((c) => {
      const fieldAccess = c.field.split(".").reduce((acc, part) => `${acc}.${part}`, "event");
      switch (c.operator) {
        case "equals":
          return `${fieldAccess} === ${JSON.stringify(c.value)}`;
        case "not_equals":
          return `${fieldAccess} !== ${JSON.stringify(c.value)}`;
        case "contains":
          return `${fieldAccess}?.includes?.(${JSON.stringify(c.value)})`;
        case "not_contains":
          return `!${fieldAccess}?.includes?.(${JSON.stringify(c.value)})`;
        case "greater_than":
          return `${fieldAccess} > ${JSON.stringify(c.value)}`;
        case "less_than":
          return `${fieldAccess} < ${JSON.stringify(c.value)}`;
        case "exists":
          return `${fieldAccess} != null`;
        case "not_exists":
          return `${fieldAccess} == null`;
      }
    })
    .join(" && ");

  const actionsCode = rule.actions
    .map((a) => {
      switch (a.type) {
        case "soundboard.play":
          return `await audio.play({ source: \`/api/soundboard/sounds/${a.soundId}/stream\`, volume: ${a.volume ?? 1} });`;
        case "soundboard.stop":
          if (a.stopAll) {
            return `await audio.stop();`;
          }
          return `await audio.stop();`;
        case "homeassistant.call_service":
          return `await homeAssistant.callService("${a.domain}", "${a.service}", ${JSON.stringify({ entity_id: a.entityId, ...a.data })});`;
        case "homeassistant.toggle":
          return `await homeAssistant.callService("homeassistant", "toggle", { entity_id: "${a.entityId}" });`;
        case "http.request":
          return `await fetch("${a.url}", { method: "${a.method}", headers: ${JSON.stringify(a.headers ?? {})}, body: ${JSON.stringify(a.body ?? {})} });`;
        case "custom":
          return a.code;
      }
    })
    .join("\n");

  const code = `
${conditionsCode ? `if (!(${conditionsCode})) return;` : ""}
${actionsCode}
  `.trim();

  return {
    name: rule.name,
    description: rule.description,
    event: rule.event,
    condition: rule.conditions.length > 0 ? conditionsCode : undefined,
    code,
    permissions: rule.permissions,
    enabled: rule.enabled,
  };
}

type EventActionStore = {
  rules: EventActionRule[];
  loading: boolean;
  error: string | null;

  fetchRules: () => Promise<void>;
  createRule: (draft: EventActionRuleDraft) => Promise<EventActionRule>;
  updateRule: (id: string, patch: Partial<EventActionRule>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
  duplicateRule: (id: string) => Promise<EventActionRule>;
  syncToAutomations: () => Promise<void>;
  getRule: (id: string) => EventActionRule | undefined;
  getRulesForEvent: (event: CombatEventType) => EventActionRule[];
};

export const useEventActionStore = create<EventActionStore>()(
  persist(
    (set, get) => ({
      rules: [],
      loading: false,
      error: null,

      fetchRules: async () => {
        // Rules are loaded from localStorage via persist middleware
        // This is just for API compatibility
      },

      createRule: async (draft) => {
        const rule: EventActionRule = {
          id: generateId(),
          ...draft,
          enabled: true,
          createdAt: now(),
          updatedAt: now(),
          lastTriggeredAt: undefined,
          triggerCount: 0,
        };
        set((state) => ({ rules: [rule, ...state.rules] }));
        return rule;
      },

      updateRule: async (id, patch) => {
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, ...patch, updatedAt: now() } : r
          ),
        }));
      },

      deleteRule: async (id) => {
        set((state) => ({ rules: state.rules.filter((r) => r.id !== id) }));
      },

      setEnabled: async (id, enabled) => {
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, enabled, updatedAt: now() } : r
          ),
        }));
      },

      duplicateRule: async (id) => {
        const original = get().rules.find((r) => r.id === id);
        if (!original) throw new Error("Rule not found");

        const duplicate: EventActionRule = {
          id: generateId(),
          name: `${original.name} (Kopie)`,
          description: original.description,
          event: original.event,
          conditions: original.conditions,
          actions: original.actions,
          permissions: original.permissions,
          enabled: false,
          createdAt: now(),
          updatedAt: now(),
          lastTriggeredAt: undefined,
          triggerCount: 0,
        };
        set((state) => ({ rules: [duplicate, ...state.rules] }));
        return duplicate;
      },

      syncToAutomations: async () => {
        const { rules } = get();
        const enabledRules = rules.filter((r) => r.enabled);

        for (const rule of enabledRules) {
          try {
            const automationPayload = ruleToAutomation(rule);
            // Check if automation with same name exists
            const existingAutomations = await AutomationApi.list();
            const existing = existingAutomations.find(
              (a) => a.name === rule.name && a.event === rule.event
            );

            if (existing) {
              await AutomationApi.update(existing.id, automationPayload);
            } else {
              await AutomationApi.create(automationPayload);
            }
          } catch (err) {
            console.error(`Failed to sync rule ${rule.name}:`, err);
          }
        }
      },

      getRule: (id) => get().rules.find((r) => r.id === id),

      getRulesForEvent: (event) =>
        get().rules.filter((r) => r.event === event && r.enabled),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ rules: state.rules }),
    }
  )
);