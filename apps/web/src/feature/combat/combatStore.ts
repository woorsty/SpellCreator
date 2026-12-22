import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { CombatApi } from "../../api/combat-api";
import { CreatureApi } from "../../api/creature-api";
import { MonsterApi } from "../../api/monster-api";
import { API_BASE } from "../../api/base";
import { CharacterService } from "@repo/domain";
import type {
  CombatState,
  Combatant,
  CharacterSheet,
  Condition,
  Encounter,
} from "@repo/domain";
import { characterSheetToCombatant } from "./utils/creatureToCombatant";
import type { ImprovedInitiativeImport } from "./utils/improvedInitiativeImport";

type CombatStore = {
  currentCombat: CombatState | null;
  loading: boolean;
  error: string | null;

  creatures: CharacterSheet[];
  creaturesLoading: boolean;
  creaturesError: string | null;

  monsters: Combatant[];
  monstersLoading: boolean;
  monstersError: string | null;

  encounters: Encounter[];
  encountersLoading: boolean;
  encountersError: string | null;

  pendingInitiative: string[] | null;

  fetchCreatures: () => Promise<void>;
  initCombat: () => Promise<void>;

  startCombat: () => Promise<void>;
  pauseCombat: () => Promise<void>;
  resumeCombat: () => Promise<void>;
  endCombat: () => Promise<void>;
  nextTurn: () => Promise<void>;
  previousTurn: () => Promise<void>;
  skipTurn: () => Promise<void>;

  addCombatant: (combatant: Omit<Combatant, "turnOrder">) => Promise<void>;
  addCombatants: (
    combatants: Omit<Combatant, "turnOrder">[],
  ) => Promise<void>;
  addMonsterToCombat: (monster: Omit<Combatant, "turnOrder">) => Promise<void>;
  removeCombatant: (combatantId: string) => Promise<void>;
  updateCombatant: (
    combatantId: string,
    patch: Partial<Omit<Combatant, "id">>,
  ) => Promise<void>;
  changeHp: (combatantId: string, change: number, source?: string) => Promise<void>;
  setTempHp: (combatantId: string, tempHp: number) => Promise<void>;
  setInitiative: (combatantId: string, initiative: number) => Promise<void>;
  reorderInitiative: (orderedIds: string[]) => Promise<void>;
  submitInitiative: (
    values: Record<string, { initiative: number; hidden: boolean }>,
  ) => Promise<void>;
  cancelInitiative: () => Promise<void>;
  applyCondition: (combatantId: string, condition: Condition) => Promise<void>;
  removeCondition: (combatantId: string, conditionId: string) => Promise<void>;

  /** conditionId -> combat round at application time (client-side countdown only) */
  conditionAppliedAt: Record<string, number>;

  fetchMonsters: () => Promise<void>;
  saveMonster: (monster: Omit<Combatant, "turnOrder">) => Promise<void>;
  updateMonster: (
    name: string,
    patch: Partial<Omit<Combatant, "turnOrder">>,
  ) => Promise<void>;
  deleteMonster: (name: string) => Promise<void>;

  fetchEncounters: () => Promise<void>;
  saveEncounter: (encounter: Encounter) => Promise<void>;
  deleteEncounter: (id: string) => Promise<void>;

  /** Character persistence (local-first, server-sync) */
  saveCharacter: (character: CharacterSheet) => Promise<void>;
  deleteCharacter: (name: string) => Promise<void>;
  updateCharacter: (
    name: string,
    patch: Partial<CharacterSheet>,
  ) => Promise<void>;

  importBundle: (bundle: ImprovedInitiativeImport) => Promise<void>;

  updateCurrentCombat: (combat: CombatState) => void;
};

export const useCombatStore = create<CombatStore>()(
  persist(
    (set, get) => ({
  currentCombat: null,
  loading: false,
  error: null,

  creatures: [],
  creaturesLoading: false,
  creaturesError: null,

  monsters: [],
  monstersLoading: false,
  monstersError: null,

  encounters: [],
  encountersLoading: false,
  encountersError: null,

  pendingInitiative: null,

  conditionAppliedAt: {},

  fetchCreatures: async () => {
    set({ creaturesLoading: true, creaturesError: null });
    try {
      const serverCreatures = await CreatureApi.listCreatures();
      set((state) => {
        // Merge server creatures with locally persisted ones (local wins on name match).
        const byName = new Map<string, CharacterSheet>();
        for (const c of serverCreatures) byName.set(c.name, c);
        for (const c of state.creatures) byName.set(c.name, c);
        return {
          creatures: [...byName.values()].sort((a, b) =>
            a.name.localeCompare(b.name),
          ),
          creaturesLoading: false,
        };
      });
    } catch (err) {
      set({
        creaturesError: (err as Error).message,
        creaturesLoading: false,
      });
    }
  },

  fetchMonsters: async () => {
    set({ monstersLoading: true, monstersError: null });
    try {
      const monsters = await MonsterApi.listMonsters();
      set({ monsters, monstersLoading: false });
    } catch (err) {
      set({
        monstersError: (err as Error).message,
        monstersLoading: false,
      });
    }
  },

  saveMonster: async (monster) => {
    try {
      await MonsterApi.createMonster(monster);
      set((state) => ({
        monsters: [...state.monsters, monster as Combatant],
      }));
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  updateMonster: async (name, patch) => {
    try {
      // Preserve the original monster's id
      const originalMonster = get().monsters.find((m) => m.name === name);
      const idToPreserve = originalMonster?.id;
      
      await MonsterApi.updateMonster(name, patch);
      set((state) => ({
        monsters: state.monsters.map((m) =>
          m.name === name ? { ...m, ...patch, id: idToPreserve ?? m.id } : m,
        ),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  deleteMonster: async (name) => {
    try {
      await MonsterApi.deleteMonster(name);
    } catch {
      // Ignore server errors; local delete still happens
    }
    set((state) => ({
      monsters: state.monsters.filter((m) => m.name !== name),
    }));
  },

  saveCharacter: async (character) => {
    try {
      await CharacterService.saveCharacter(character, API_BASE);
    } catch {
      // Server unreachable; character is still persisted locally below.
    }
    set((state) => ({
      creatures: [
        ...state.creatures.filter((c) => c.name !== character.name),
        character,
      ],
    }));
  },

  deleteCharacter: async (name) => {
    try {
      await CreatureApi.deleteCharacter(name);
    } catch {
      // Ignore server errors; local delete still happens
    }
    set((state) => ({
      creatures: state.creatures.filter((c) => c.name !== name),
    }));
  },

  updateCharacter: async (name, patch) => {
    const existing = get().creatures.find((c) => c.name === name);
    if (!existing) return;
    try {
      await CharacterService.saveCharacter({ ...existing, ...patch }, API_BASE);
    } catch {
      // Server unreachable; local update still happens below.
    }
    set((state) => ({
      creatures: state.creatures.map((c) =>
        c.name === name ? { ...c, ...patch } : c,
      ),
    }));
  },

  fetchEncounters: async () => {
    set({ encountersLoading: true, encountersError: null });
    try {
      const encounters = await CombatApi.listEncounters();
      set((state) => {
        // Merge server encounters with locally persisted ones (local wins on id match).
        const byId = new Map<string, Encounter>();
        for (const e of encounters) byId.set(e.id, e);
        for (const e of state.encounters) byId.set(e.id, e);
        return {
          encounters: [...byId.values()].sort((a, b) =>
            b.updatedAt.localeCompare(a.updatedAt),
          ),
          encountersLoading: false,
        };
      });
    } catch (err) {
      set({
        encountersError: (err as Error).message,
        encountersLoading: false,
      });
    }
  },

  saveEncounter: async (encounter) => {
    try {
      const saved = await CombatApi.saveEncounter(encounter);
      set((state) => ({
        encounters: [saved, ...state.encounters.filter((e) => e.id !== saved.id)],
      }));
    } catch (err) {
      // Persist locally even if the server is unreachable.
      set((state) => ({
        encounters: [encounter, ...state.encounters.filter((e) => e.id !== encounter.id)],
        error: (err as Error).message,
      }));
    }
  },

  deleteEncounter: async (id) => {
    try {
      await CombatApi.deleteEncounter(id);
    } catch {
      // Ignore server errors; local delete still happens
    }
    set((state) => ({
      encounters: state.encounters.filter((e) => e.id !== id),
    }));
  },

  importBundle: async (bundle) => {
    set({ loading: true, error: null });
    try {
      const errors: string[] = [];
      for (const monster of bundle.monsters) {
        try {
          await MonsterApi.createMonster(monster);
        } catch (err) {
          errors.push(`Monster "${monster.name}": ${(err as Error).message}`);
        }
      }
      // Spielercharaktere und Encounters werden beim Import NUR lokal
      // (localStorage via zustand persist) gespeichert, niemals auf dem Server.
      for (const player of bundle.players) {
        try {
          set((state) => ({
            creatures: [
              ...state.creatures.filter((c) => c.name !== player.name),
              player,
            ],
          }));
        } catch (err) {
          errors.push(`Spieler "${player.name}": ${(err as Error).message}`);
        }
      }
      for (const encounter of bundle.encounters) {
        try {
          set((state) => ({
            encounters: [
              encounter,
              ...state.encounters.filter((e) => e.id !== encounter.id),
            ],
          }));
        } catch (err) {
          errors.push(`Encounter "${encounter.name}": ${(err as Error).message}`);
        }
      }
      await get().fetchMonsters();
      await get().fetchCreatures();
      await get().fetchEncounters();
      set({ loading: false });
      if (errors.length > 0) {
        set({ error: errors.join("; ") });
      }
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
      throw err;
    }
  },

  addMonsterToCombat: async (monster) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.addCombatant(id, monster);
      set({
        currentCombat: combat,
        pendingInitiative:
          combat.status === "active" ? [monster.id] : get().pendingInitiative,
      });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  initCombat: async () => {
    const existing = get().currentCombat;
    if (existing) {
      // The combat is persisted in the browser, but the server may no longer
      // have it (e.g. server data cleared or restored on another machine).
      // Verify and recreate it from the persisted combatants when missing.
      try {
        await CombatApi.getCombat(existing.id);
        return;
      } catch (err) {
        if (!(err as Error).message.includes("not found")) {
          set({ error: (err as Error).message });
          return;
        }
      }
      set({ loading: true, error: null });
      try {
        let combat = await CombatApi.createCombat(existing.name);
        for (const combatant of existing.combatants) {
          combat = await CombatApi.addCombatant(combat.id, combatant);
        }
        if (existing.status === "active" || existing.status === "paused") {
          combat = await CombatApi.startCombat(combat.id);
          if (existing.status === "paused") {
            combat = await CombatApi.pauseCombat(combat.id);
          }
        }
        set({ currentCombat: combat, loading: false });
      } catch (err) {
        set({ error: (err as Error).message, loading: false });
      }
      return;
    }
    set({ loading: true, error: null });
    try {
      const combat = await CombatApi.createCombat("Aktueller Kampf");
      set({ currentCombat: combat, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  startCombat: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.startCombat(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  pauseCombat: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.pauseCombat(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  resumeCombat: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.resumeCombat(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  endCombat: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.endCombat(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  nextTurn: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.nextTurn(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  previousTurn: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.previousTurn(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  skipTurn: async () => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.skipTurn(id);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  addCombatant: async (combatant) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.addCombatant(id, combatant);
      set({
        currentCombat: combat,
        pendingInitiative:
          combat.status === "active" ? [combatant.id] : get().pendingInitiative,
      });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  addCombatants: async (combatants) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      let combat = get().currentCombat;
      for (const combatant of combatants) {
        combat = await CombatApi.addCombatant(id, combatant);
        set({ currentCombat: combat });
      }
      if (combat && combat.status === "active") {
        set({ pendingInitiative: combatants.map((c) => c.id) });
      }
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  removeCombatant: async (combatantId) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      await CombatApi.removeCombatant(id, combatantId);
      set((state) => ({
        currentCombat: state.currentCombat
          ? {
              ...state.currentCombat,
              combatants: state.currentCombat.combatants.filter(
                (c) => c.id !== combatantId,
              ),
            }
          : null,
      }));
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },
  updateCombatant: async (combatantId, patch) => {
    const id = get().currentCombat?.id;
    if (!id) return;

    try {
      const combat = await CombatApi.updateCombatant(id, combatantId, patch);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  reorderInitiative: async (orderedIds) => {
    const combat = get().currentCombat;
    if (!combat || combat.combatants.length === 0) return;

    const byId = new Map(combat.combatants.map((c) => [c.id, c]));
    // Preserve the existing initiative values (highest first) and reassign
    // them to the new order so the sort reflects the drag-and-drop result.
    const initiativeValues = combat.combatants
      .map((c) => c.initiative)
      .sort((a, b) => b - a);
    const ordered = orderedIds
      .map((id) => byId.get(id))
      .filter((c): c is Combatant => !!c);

    try {
      for (let i = 0; i < ordered.length; i++) {
        const combatant = ordered[i];
        const newInitiative = initiativeValues[i] ?? combatant.initiative;
        const newTurnOrder = ordered.length - i;
        if (
          combatant.initiative !== newInitiative ||
          combatant.turnOrder !== newTurnOrder
        ) {
          await CombatApi.updateCombatant(combat.id, combatant.id, {
            initiative: newInitiative,
            turnOrder: newTurnOrder,
          });
        }
      }
      const updated = await CombatApi.getCombat(combat.id);
      set({ currentCombat: updated });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  changeHp: async (combatantId, change, source) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.changeHp(id, combatantId, change, source);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  setTempHp: async (combatantId, tempHp) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.setTempHp(id, combatantId, tempHp);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  setInitiative: async (combatantId, initiative) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.setInitiative(id, combatantId, initiative);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  submitInitiative: async (values) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      let combat = get().currentCombat;
      for (const [combatantId, value] of Object.entries(values)) {
        combat = await CombatApi.setInitiative(id, combatantId, value.initiative);
        combat = await CombatApi.updateCombatant(id, combatantId, {
          hidden: value.hidden,
        });
      }
      set({ currentCombat: combat, pendingInitiative: null });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  cancelInitiative: async () => {
    const ids = get().pendingInitiative;
    if (!ids || ids.length === 0) return;
    const id = get().currentCombat?.id;
    try {
      for (const combatantId of ids) {
        if (id) await CombatApi.removeCombatant(id, combatantId);
      }
      set((state) => ({
        currentCombat: state.currentCombat
          ? {
              ...state.currentCombat,
              combatants: state.currentCombat.combatants.filter(
                (c) => !ids.includes(c.id),
              ),
            }
          : null,
        pendingInitiative: null,
      }));
    } catch (err) {
      set({ error: (err as Error).message, pendingInitiative: null });
    }
  },

  applyCondition: async (combatantId, condition) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const currentRound = get().currentCombat?.round ?? 1;
      const combat = await CombatApi.applyCondition(id, combatantId, condition);
      set((state) => ({
        currentCombat: combat,
        conditionAppliedAt: {
          ...state.conditionAppliedAt,
          [condition.id]: currentRound,
        },
      }));
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  removeCondition: async (combatantId, conditionId) => {
    const id = get().currentCombat?.id;
    if (!id) return;
    try {
      const combat = await CombatApi.removeCondition(id, combatantId, conditionId);
      set({ currentCombat: combat });
    } catch (err) {
      set({ error: (err as Error).message });
    }
  },

  updateCurrentCombat: (combat) => set({ currentCombat: combat }),
    }),
    {
      name: "spellcreator-combat",
      storage: createJSONStorage(() => localStorage),
      version: 1,
      partialize: (state) => ({
        currentCombat: state.currentCombat,
        encounters: state.encounters,
        creatures: state.creatures,
        conditionAppliedAt: state.conditionAppliedAt,
      }),
    },
  ),
);
