import React, { useMemo } from "react";
import type { Sound } from "../../types";
import { SoundPad } from "./SoundPad";

interface SoundGridProps {
  sounds: Sound[];
  activeSceneId: string | null;
  audioUrls: Map<string, string>;
  playingIds: Set<string>;
  currentExploreAmbienceId: string | null;
  currentCombatAmbienceId: string | null;
  onPlay: (sound: Sound) => void;
  onStop: (soundId: string) => void;
}

export function SoundGrid({
  sounds,
  activeSceneId,
  audioUrls,
  playingIds,
  onPlay,
  onStop,
}: SoundGridProps) {
  const sceneSounds = useMemo(
    () => (activeSceneId ? sounds.filter((s) => s.sceneIds?.includes(activeSceneId)) : []),
    [sounds, activeSceneId]
  );

  const oneShots = useMemo(
    () => sceneSounds.filter((s) => s.type === "oneshot"),
    [sceneSounds]
  );

  const groupedOneShots = useMemo(() => {
    const groups = new Map<string, Sound[]>();
    oneShots.forEach((sound) => {
      const category = sound.category || "Allgemein";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category)!.push(sound);
    });
    return groups;
  }, [oneShots]);

  if (!activeSceneId) {
    return null;
  }

  if (sceneSounds.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon"></div>
        <h2 className="empty-title">Noch keine Sounds</h2>
        <p className="empty-desc">
          Importiere One-Shot-Sounds ueber den Einstellungen-Tab.
        </p>
      </div>
    );
  }

  if (groupedOneShots.size === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon"></div>
        <h2 className="empty-title">Keine One-Shots in dieser Szene</h2>
        <p className="empty-desc">
          Weise Sounds dieser Szene zu oder importiere neue.
        </p>
      </div>
    );
  }

  return (
    <div className="soundboard-view">
      {Array.from(groupedOneShots.entries()).map(([category, soundsInCat]) => (
        <section key={category} className="pad-section">
          <h3 className="section-title">
            {category} ({soundsInCat.length})
          </h3>
          <div className="sound-grid">
            {soundsInCat.map((sound) => {
              const isPlaying = playingIds.has(sound.id);
              return (
                <SoundPad
                  key={sound.id}
                  sound={sound}
                  isPlaying={isPlaying}
                  audioUrl={audioUrls.get(sound.id) ?? null}
                  onPlay={onPlay}
                  onStop={onStop}
                />
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
