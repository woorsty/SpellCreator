import { store } from "../../soundboard/db/storage";

const playing = new Map<string, HTMLAudioElement>();

async function getSoundBlobUrl(soundId: string): Promise<string | null> {
  const blob = await store.get<{ buffer: ArrayBuffer; mimeType: string }>(
    "blobs",
    soundId,
  );
  if (!blob) return null;
  const blobObj = new Blob([blob.buffer], { type: blob.mimeType });
  return URL.createObjectURL(blobObj);
}

/** Plays a sound by its id from the soundboard library. Resolves when playback starts. */
export async function playSoundById(soundId: string, volume = 1): Promise<void> {
  stopSound(soundId);
  const url = await getSoundBlobUrl(soundId);
  if (!url) return;
  const audio = new Audio(url);
  audio.volume = volume;
  playing.set(soundId, audio);
  try {
    await audio.play();
  } catch {
    // Autoplay was blocked or the audio failed; ignore silently.
  }
}

/** Stops a single previously played sound (if any). */
export function stopSound(soundId: string): void {
  const audio = playing.get(soundId);
  if (audio) {
    audio.pause();
    audio.src = "";
    playing.delete(soundId);
  }
}

/** Stops every sound played through this helper. */
export function stopAllPlayedSounds(): void {
  for (const id of Array.from(playing.keys())) stopSound(id);
}