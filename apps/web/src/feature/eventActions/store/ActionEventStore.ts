import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  ActionContext,
  ActionEventRule,
  ActionEventRuleDraft,
  ActionTargetType,
} from "../types";
import {
  findFiringActionEventRules,
  findMatchingActionEventRules,
} from "../utils/actionEventMatching";
import { executeEventActions } from "../utils/executeEventActions";
import { mergeActionEventRules } from "../utils/actionEventTransfer";

const STORAGE_KEY = "spellcreator-action-events";
const STORAGE_VERSION = 1;

function generateId(): string {
  return `aer-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function now(): string {
  return new Date().toISOString();
}

type ActionEventStore = {
  rules: ActionEventRule[];
  loading: boolean;
  error: string | null;

  fetchRules: () => Promise<void>;
  createRule: (draft: ActionEventRuleDraft) => Promise<ActionEventRule>;
  updateRule: (id: string, patch: Partial<ActionEventRule>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  setEnabled: (id: string, enabled: boolean) => Promise<void>;
  /** Replace or merge imported rules. */
  importRules: (
    rules: ActionEventRule[],
    mode: "replace" | "merge",
  ) => void;
  /** Set the condition (JS expression) — intended to be used by the Combat Manager. */
  setCondition: (id: string, condition: string | undefined) => Promise<void>;

  getRule: (id: string) => ActionEventRule | undefined;
  getRulesForAction: (
    combatantId: string,
    actionType: ActionTargetType,
    actionName: string,
  ) => ActionEventRule[];
  /** Fire all matching, enabled rules whose condition holds; executes their actions. */
  fireAction: (context: ActionContext) => Promise<{ fired: number; failed: number }>;
};

export const useActionEventStore = create<ActionEventStore>()(
  persist(
    (set, get) => ({
      rules: [],
      loading: false,
      error: null,

      fetchRules: async () => {
        // Rules are persisted in localStorage via the persist middleware.
      },

      createRule: async (draft) => {
        const rule: ActionEventRule = {
          id: generateId(),
          ...draft,
          enabled: true,
          condition: undefined,
          createdAt: now(),
          updatedAt: now(),
        };
        set((state) => ({ rules: [rule, ...state.rules] }));
        return rule;
      },

      updateRule: async (id, patch) => {
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, ...patch, updatedAt: now() } : r,
          ),
        }));
      },

      deleteRule: async (id) => {
        set((state) => ({ rules: state.rules.filter((r) => r.id !== id) }));
      },

      importRules: (rules, mode) => {
        if (mode === "replace") {
          set({ rules });
          return;
        }
        set((state) => ({
          rules: mergeActionEventRules(state.rules, rules),
        }));
      },

      setEnabled: async (id, enabled) => {
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, enabled, updatedAt: now() } : r,
          ),
        }));
      },

      setCondition: async (id, condition) => {
        set((state) => ({
          rules: state.rules.map((r) =>
            r.id === id ? { ...r, condition, updatedAt: now() } : r,
          ),
        }));
      },

      getRule: (id) => get().rules.find((r) => r.id === id),

      getRulesForAction: (combatantId, actionType, actionName) =>
        get().rules.filter(
          (r) =>
            r.actionType === actionType &&
            r.actionName === actionName &&
            (r.combatantId === undefined || r.combatantId === combatantId),
        ),

      fireAction: async (context) => {
        const firing = findFiringActionEventRules(get().rules, context);
        let failed = 0;
        for (const rule of firing) {
          const result = await executeEventActions(rule.actions, context);
          failed += result.failed;
        }
        return { fired: firing.length, failed };
      },
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ rules: state.rules }),
    },
  ),
);

// Re-export the matching helper for convenience/tests.
export { findMatchingActionEventRules };