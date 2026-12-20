import { API_BASE } from "../../../api/base";
import type { ActionContext, EventAction } from "../types";
import { playSoundById, stopAllPlayedSounds, stopSound } from "./soundPlayback";

const HA_SERVICE_BASE = `${API_BASE}/automation/ha/service`;

async function callHomeAssistant(
  domain: string,
  service: string,
  data?: Record<string, unknown>,
): Promise<void> {
  const res = await fetch(HA_SERVICE_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ domain, service, data: data ?? {} }),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Home Assistant ${domain}.${service} failed: ${res.status} ${text}`);
  }
}

async function executeAction(action: EventAction, _context: ActionContext): Promise<void> {
  switch (action.type) {
    case "soundboard.play":
      await playSoundById(action.soundId, action.volume ?? 1);
      return;
    case "soundboard.stop":
      if (action.stopAll) {
        stopAllPlayedSounds();
      } else if (action.soundId) {
        stopSound(action.soundId);
      }
      return;
    case "http.request": {
      const res = await fetch(action.url, {
        method: action.method,
        headers: action.headers,
        body: action.body ? JSON.stringify(action.body) : undefined,
      });
      if (!res.ok) {
        throw new Error(`HTTP ${action.method} ${action.url} failed: ${res.status}`);
      }
      return;
    }
    case "homeassistant.call_service":
      await callHomeAssistant(action.domain, action.service, { entity_id: action.entityId, ...action.data });
      return;
    case "homeassistant.toggle":
      await callHomeAssistant("homeassistant", "toggle", { entity_id: action.entityId });
      return;
    case "custom":
      // Custom actions are executed by the backend automation runtime; they are
      // not executed inline here.
      return;
  }
}

/**
 * Executes the given actions in order. Individual failures are logged and do not
 * abort the remaining actions. Returns the number of actions that failed.
 */
export async function executeEventActions(
  actions: EventAction[],
  context: ActionContext,
): Promise<{ failed: number }> {
  let failed = 0;
  for (const action of actions) {
    try {
      await executeAction(action, context);
    } catch (err) {
      failed++;
      console.error("[executeEventActions] action failed:", action.type, err);
    }
  }
  return { failed };
}