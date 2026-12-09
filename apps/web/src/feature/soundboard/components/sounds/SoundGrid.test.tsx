import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import React from "react";
import type { Sound } from "../../types";
import { SoundGrid } from "./SoundGrid";

const baseSound: Sound = {
  id: "s-1",
  sceneIds: ["scene-1"],
  name: "Feuerball",
  fileName: "fireball.mp3",
  mimeType: "audio/mpeg",
  type: "oneshot",
  volume: 1,
  loop: false,
  category: "Kampf",
  createdAt: Date.now(),
};

const baseProps = {
  sounds: [baseSound],
  activeSceneId: "scene-1" as string | null,
  audioUrls: new Map([["s-1", "blob:http://localhost/sound-1"]]),
  playingIds: new Set<string>(),
  currentExploreAmbienceId: null as string | null,
  currentCombatAmbienceId: null as string | null,
  onPlay: vi.fn(),
  onStop: vi.fn(),
};

function renderGrid(props: Partial<typeof baseProps> = {}) {
  return render(
    <SoundGrid
      sounds={props.sounds ?? baseProps.sounds}
      activeSceneId={props.activeSceneId === undefined ? baseProps.activeSceneId : props.activeSceneId}
      audioUrls={props.audioUrls ?? baseProps.audioUrls}
      playingIds={props.playingIds ?? baseProps.playingIds}
      currentExploreAmbienceId={props.currentExploreAmbienceId ?? baseProps.currentExploreAmbienceId}
      currentCombatAmbienceId={props.currentCombatAmbienceId ?? baseProps.currentCombatAmbienceId}
      onPlay={props.onPlay ?? baseProps.onPlay}
      onStop={props.onStop ?? baseProps.onStop}
    />
  );
}

describe("SoundGrid", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should_render_null_when_no_active_scene", () => {
    const { container } = renderGrid({ activeSceneId: null });
    expect(container.firstChild).toBeNull();
  });

  it("should_render_empty_state_when_no_sounds", () => {
    renderGrid({ sounds: [] });
    expect(screen.getByText("Noch keine Sounds")).not.toBeNull();
  });

  it("should_render_empty_state_when_no_one_shots", () => {
    const ambienceSound: Sound = {
      ...baseSound,
      id: "s-2",
      name: "Wald",
      type: "ambience",
      category: undefined,
    };
    renderGrid({ sounds: [ambienceSound] });
    expect(screen.getByText("Keine One-Shots in dieser Szene")).not.toBeNull();
  });

  it("should_render_categorized_pads", () => {
    renderGrid();
    expect(screen.getByText("Kampf (1)")).not.toBeNull();
    expect(screen.getByText("Feuerball")).not.toBeNull();
  });

  it("should_group_uncategorized_sounds_under_Allgemein", () => {
    const uncategorized: Sound = {
      ...baseSound,
      id: "s-2",
      name: "Heilung",
      category: undefined,
    };
    renderGrid({ sounds: [baseSound, uncategorized] });
    expect(screen.getByText("Allgemein (1)")).not.toBeNull();
    expect(screen.getByText("Heilung")).not.toBeNull();
  });

  it("should_disable_pad_when_no_audioUrl", () => {
    const { container } = renderGrid({ audioUrls: new Map() });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });
});
