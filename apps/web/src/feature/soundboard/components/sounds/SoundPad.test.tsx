import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { Sound } from "../../types";
import { SoundPad } from "./SoundPad";

const baseSound: Sound = {
  id: "s-1",
  sceneIds: [],
  name: "Feuerball",
  fileName: "fireball.mp3",
  mimeType: "audio/mpeg",
  type: "oneshot",
  volume: 1,
  loop: false,
  createdAt: Date.now(),
};

function renderPad(props: Partial<SoundPadProps> = {}) {
  const sound = props.sound ?? baseSound;
  const onPlay = vi.fn();
  const onStop = vi.fn();
  return {
    ...render(
      <SoundPad
        sound={sound}
        isPlaying={props.isPlaying ?? false}
        audioUrl={props.audioUrl === undefined ? "blob:http://localhost/sound-1" : props.audioUrl}
        onPlay={onPlay}
        onStop={onStop}
      />
    ),
    onPlay,
    onStop,
  };
}

interface SoundPadProps {
  sound?: Sound;
  isPlaying?: boolean;
  audioUrl?: string | null;
}

describe("SoundPad", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("should_render_sound_name", () => {
    renderPad();
    expect(screen.getByText("Feuerball")).not.toBeNull();
  });

  it("should_set_aria_label_to_sound_name", () => {
    renderPad();
    expect(screen.getByLabelText("Feuerball")).not.toBeNull();
  });

  it("should_call_onPlay_when_clicked_and_not_playing", () => {
    const { onPlay } = renderPad({ isPlaying: false });
    fireEvent.click(screen.getByLabelText("Feuerball"));
    expect(onPlay).toHaveBeenCalledWith(baseSound);
  });

  it("should_call_onStop_when_clicked_and_playing", () => {
    const { onStop } = renderPad({ isPlaying: true });
    fireEvent.click(screen.getByLabelText("Feuerball"));
    expect(onStop).toHaveBeenCalledWith("s-1");
  });

  it("should_show_playing_indicator_when_isPlaying", () => {
    renderPad({ isPlaying: true });
    expect(screen.getByText("läuft")).not.toBeNull();
  });

  it("should_not_show_playing_indicator_when_not_playing", () => {
    renderPad({ isPlaying: false });
    expect(screen.queryByText("läuft")).toBeNull();
  });

  it("should_be_disabled_when_no_audioUrl", () => {
    const { container } = renderPad({ audioUrl: null });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.disabled).toBe(true);
  });

  it("should_not_be_disabled_when_audioUrl_is_set", () => {
    const { container } = renderPad({ audioUrl: "blob:http://localhost/sound-1" });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.disabled).toBe(false);
  });

  it("should_set_aria_pressed_to_true_when_playing", () => {
    const { container } = renderPad({ isPlaying: true });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it("should_set_aria_pressed_to_false_when_not_playing", () => {
    const { container } = renderPad({ isPlaying: false });
    const button = container.querySelector("button") as HTMLButtonElement;
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });
});
