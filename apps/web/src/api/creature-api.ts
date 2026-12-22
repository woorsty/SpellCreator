import { API_BASE } from "./base";
import type { CharacterSheet } from "@repo/domain";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export const CreatureApi = {
  async listCreatures(): Promise<CharacterSheet[]> {
    return json<CharacterSheet[]>(
      await fetch(`${API_BASE}/api/characters`),
    );
  },

  async deleteCharacter(name: string): Promise<void> {
    await json<{ ok: boolean }>(
      await fetch(`${API_BASE}/api/characters/${encodeURIComponent(name)}`, {
        method: "DELETE",
      }),
    );
  },

  async uploadCharacterImage(
    name: string,
    file: File,
  ): Promise<{ ok: boolean; url: string }> {
    const formData = new FormData();
    formData.append("image", file);
    const res = await fetch(`${API_BASE}/api/characters/${encodeURIComponent(name)}/image`, {
      method: "POST",
      body: formData,
    });
    return json<{ ok: boolean; url: string }>(res);
  },

  async deleteCharacterImage(name: string): Promise<{ ok: boolean }> {
    return json<{ ok: boolean }>(
      await fetch(`${API_BASE}/api/characters/${encodeURIComponent(name)}/image`, {
        method: "DELETE",
      }),
    );
  },
};
