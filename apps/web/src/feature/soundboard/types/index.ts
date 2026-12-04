export type SoundId = string;
export type SceneId = string;

export type SoundType = "ambience" | "oneshot";
export type AmbienceType = "explore" | "combat";

export interface Sound {
  id: SoundId;
  sceneIds: SceneId[];
  name: string;
  fileName: string;
  mimeType: string;
  type: SoundType;
  ambienceType?: AmbienceType;
  sceneAmbienceTypes?: Record<SceneId, AmbienceType>;
  volume: number;
  loop: boolean;
  category?: string;
  createdAt: number;
}

export interface Scene {
  id: SceneId;
  name: string;
  color: string;
  soundIds: SoundId[];
  mode: "off" | "explore" | "combat";
  category?: string;
  oneShotCategories?: string[];
  createdAt: number;
}

export interface BlobEntry {
  id: string;
  buffer: ArrayBuffer;
  mimeType: string;
}

export interface AppError {
  message: string;
  code: "import_failed" | "storage_failed" | "audio_failed" | "unknown";
}

export const DEFAULT_COLORS = [
  "#6366f1", "#ec4899", "#ef4444", "#f59e0b", "#84cc16",
  "#10b981", "#06b6d4", "#3b82f6", "#a855f7", "#f97316",
];

export type Tab = "scenes" | "soundboard" | "import";

export const TABS: { id: Tab; label: string }[] = [
  { id: "scenes", label: "Szenenauswahl" },
  { id: "soundboard", label: "Soundboard" },
  { id: "import", label: "Einstellungen" },
];

export function createId(): string {
  return crypto.randomUUID();
}

export function now(): number {
  return Date.now();
}

/**
 * Returns the ambience playlist (Erkunden/Kampf) for a sound within a specific scene.
 * Falls back to the sound's import-time ambienceType if no per-scene override exists.
 */
export function getAmbienceTypeForScene(
  sound: Sound,
  sceneId: SceneId
): AmbienceType | undefined {
  return sound.sceneAmbienceTypes?.[sceneId] ?? sound.ambienceType;
}