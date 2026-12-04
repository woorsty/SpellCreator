import { useCallback, useEffect, useRef, useState } from "react";
import type { Sound, AmbienceType } from "../types";
import { getAmbienceTypeForScene } from "../types";

export function useAudio() {
  const exploreAmbienceRef = useRef<HTMLAudioElement | null>(null);
  const combatAmbienceRef = useRef<HTMLAudioElement | null>(null);
  const oneShots = useRef<Map<string, HTMLAudioElement>>(new Map());
  const urls = useRef<Map<string, string>>(new Map());
  const [playingOneShotIds, setPlayingOneShotIds] = useState<Set<string>>(new Set());
  const [currentExploreAmbienceId, setCurrentExploreAmbienceId] = useState<string | null>(null);
  const [currentCombatAmbienceId, setCurrentCombatAmbienceId] = useState<string | null>(null);
  const stoppedRef = useRef(false);

  const registerUrl = useCallback((id: string, url: string) => {
    const u = urls.current;
    const prev = u.get(id);
    if (prev) URL.revokeObjectURL(prev);
    u.set(id, url);
  }, []);

  const getUrl = useCallback((id: string): string | null => {
    return urls.current.get(id) ?? null;
  }, []);

  const revokeUrl = useCallback((id: string) => {
    const u = urls.current;
    const url = u.get(id);
    if (url) {
      URL.revokeObjectURL(url);
      u.delete(id);
    }
  }, []);

  const playAmbience = useCallback(
    (
      sceneId: string,
      availableSounds: Sound[],
      getUrl: (id: string) => string | null,
      ambienceType: AmbienceType
    ) => {
      if (stoppedRef.current) return;

      const ambiences = availableSounds.filter(
        (s) => s.sceneIds?.includes(sceneId) && s.type === "ambience" && getAmbienceTypeForScene(s, sceneId) === ambienceType
      );
      if (ambiences.length === 0) {
        if (ambienceType === "explore") setCurrentExploreAmbienceId(null);
        else setCurrentCombatAmbienceId(null);
        return;
      }
      const sound = ambiences[Math.floor(Math.random() * ambiences.length)];
      const url = getUrl(sound.id);
      if (!url) return;

      const audio = new Audio(url);
      audio.loop = true;
      audio.volume = sound.volume;

      const cleanup = () => {
        if (ambienceType === "explore") {
          exploreAmbienceRef.current = null;
          setCurrentExploreAmbienceId(null);
        } else {
          combatAmbienceRef.current = null;
          setCurrentCombatAmbienceId(null);
        }
        if (!stoppedRef.current) {
          playAmbience(sceneId, availableSounds, getUrl, ambienceType);
        }
      };

      if (ambienceType === "explore") {
        exploreAmbienceRef.current = audio;
        setCurrentExploreAmbienceId(sound.id);
      } else {
        combatAmbienceRef.current = audio;
        setCurrentCombatAmbienceId(sound.id);
      }

      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    },
    []
  );

  const stopAmbience = useCallback((ambienceType?: AmbienceType) => {
    stoppedRef.current = true;
    if (!ambienceType || ambienceType === "explore") {
      const a = exploreAmbienceRef.current;
      if (a) {
        a.onended = null;
        a.onerror = null;
        a.pause();
        a.src = "";
        exploreAmbienceRef.current = null;
      }
      setCurrentExploreAmbienceId(null);
    }
    if (!ambienceType || ambienceType === "combat") {
      const a = combatAmbienceRef.current;
      if (a) {
        a.onended = null;
        a.onerror = null;
        a.pause();
        a.src = "";
        combatAmbienceRef.current = null;
      }
      setCurrentCombatAmbienceId(null);
    }
    stoppedRef.current = false;
  }, []);

  const stopOneShot = useCallback((id: string) => {
    const a = oneShots.current.get(id);
    if (a) {
      a.pause();
      a.src = "";
      oneShots.current.delete(id);
    }
    setPlayingOneShotIds((prev) => {
      const n = new Set(prev);
      n.delete(id);
      return n;
    });
  }, []);

  const playOneShot = useCallback(
    (sound: Sound, url: string) => {
      stopOneShot(sound.id);
      const audio = new Audio(url);
      audio.loop = false;
      audio.volume = sound.volume;
      oneShots.current.set(sound.id, audio);
      setPlayingOneShotIds((prev) => {
        const n = new Set(prev);
        n.add(sound.id);
        return n;
      });
      const cleanup = () => {
        oneShots.current.delete(sound.id);
        setPlayingOneShotIds((prev) => {
          const n = new Set(prev);
          n.delete(sound.id);
          return n;
        });
      };
      audio.onended = cleanup;
      audio.onerror = cleanup;
      audio.play().catch(cleanup);
    },
    [stopOneShot]
  );

  const stopAll = useCallback(() => {
    stopAmbience();
    oneShots.current.forEach((a) => {
      a.pause();
      a.src = "";
    });
    oneShots.current.clear();
    setPlayingOneShotIds(new Set());
  }, [stopAmbience]);

  useEffect(() => {
    return () => {
      stoppedRef.current = true;
      stopAll();
      const currentUrls = urls.current;
      currentUrls.forEach((url) => URL.revokeObjectURL(url));
      currentUrls.clear();
    };
  }, [stopAll]);

  return {
    playingOneShotIds,
    currentExploreAmbienceId,
    currentCombatAmbienceId,
    playAmbience,
    stopAmbience,
    playOneShot,
    stopOneShot,
    stopAll,
    registerUrl,
    getUrl,
    revokeUrl,
  };
}