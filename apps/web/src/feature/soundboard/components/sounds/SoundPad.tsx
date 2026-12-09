import React, { useCallback } from "react";
import type { Sound } from "../../types";

interface SoundPadProps {
  sound: Sound;
  isPlaying: boolean;
  audioUrl: string | null;
  onPlay: (sound: Sound) => void;
  onStop: (soundId: string) => void;
}

export function SoundPad({
  sound,
  isPlaying,
  audioUrl,
  onPlay,
  onStop,
}: SoundPadProps) {
  const handleClick = useCallback(() => {
    if (isPlaying) {
      onStop(sound.id);
    } else {
      onPlay(sound);
    }
  }, [sound, isPlaying, onPlay, onStop]);

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
    },
    []
  );

  return (
    <div className="sound-pad-wrap">
      <button
        className={`sound-pad ${isPlaying ? "playing" : ""}`}
        onClick={handleClick}
        onContextMenu={handleContextMenu}
        aria-label={sound.name}
        aria-pressed={isPlaying}
        title={sound.name}
        disabled={!audioUrl}
      >
        <div className="pad-name">{sound.name}</div>
        {isPlaying && (
          <div className="playing-indicator">
            <span className="pulse-dot" /> läuft
          </div>
        )}
      </button>
    </div>
  );
}
