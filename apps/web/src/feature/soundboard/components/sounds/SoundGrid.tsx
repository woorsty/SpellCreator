import React from "react";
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
  currentExploreAmbienceId,
  currentCombatAmbienceId,
  onPlay,
  onStop,
}: SoundGridProps) {
  if (!activeSceneId) return null;

  const sceneSounds = sounds.filter((s) => s.sceneIds?.includes(activeSceneId));

  const ambiences = sceneSounds.filter((s) => s.type === "ambience");
  const oneShots = sceneSounds.filter((s) => s.type === "oneshot");

  const exploreAmbience = ambiences.find(
    (s) => s.type === "ambience" && (s.ambienceType === "explore" || !s.ambienceType)
  );
  const combatAmbience = ambiences.find(
    (s) => s.type === "ambience" && s.ambienceType === "combat"
  );

  return (
    <div className="soundboard">
      <section className="panel ambience-panel">
        <h2>Ambience</h2>
        <div className="ambience-row">
          <div className="ambience-slot explore">
            <h3>Erkunden</h3>
            {exploreAmbience && (
              <SoundPad
                sound={exploreAmbience}
                isPlaying={currentExploreAmbienceId === exploreAmbience.id}
                audioUrl={audioUrls.get(exploreAmbience.id) ?? null}
                onPlay={onPlay}
                onStop={onStop}
              />
            )}
            {!exploreAmbience && <div className="empty-slot">Kein Erkunden-Sound</div>}
          </div>
          <div className="ambience-slot combat">
            <h3>Kampf</h3>
            {combatAmbience && (
              <SoundPad
                sound={combatAmbience}
                isPlaying={currentCombatAmbienceId === combatAmbience.id}
                audioUrl={audioUrls.get(combatAmbience.id) ?? null}
                onPlay={onPlay}
                onStop={onStop}
              />
            )}
            {!combatAmbience && <div className="empty-slot">Kein Kampf-Sound</div>}
          </div>
        </div>
      </section>

      <section className="panel oneshot-panel">
        <h2>One-Shots</h2>
        {oneShots.length === 0 ? (
          <div className="empty-state">Keine One-Shots in dieser Szene</div>
        ) : (
          <div className="sound-grid">
            {oneShots.map((sound) => (
              <SoundPad
                key={sound.id}
                sound={sound}
                isPlaying={playingIds.has(sound.id)}
                audioUrl={audioUrls.get(sound.id) ?? null}
                onPlay={onPlay}
                onStop={onStop}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}