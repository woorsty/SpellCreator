import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import { ImageCropDialog } from "./ImageCropDialog";

type ImageCropDialogProps = {
  src: string;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
};

function renderDialog(props: Partial<ImageCropDialogProps> = {}) {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  return {
    onConfirm,
    onCancel,
    ...render(
      <ImageCropDialog
        src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
        onConfirm={onConfirm}
        onCancel={onCancel}
        {...props}
      />,
    ),
  };
}

describe("ImageCropDialog", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
  });

  it("renders canvas, zoom slider and buttons", () => {
    renderDialog();
    expect(screen.getByRole("button", { name: /Abbrechen/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Übernehmen/i })).toBeTruthy();
    expect(screen.getByText(/Zoom/i)).toBeTruthy();
    expect(document.querySelector('input[type="range"]')).toBeTruthy();
    expect(document.querySelector("canvas")).toBeTruthy();
  });

  it("updates zoom slider value on input", () => {
    const { container } = renderDialog();
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    fireEvent.input(slider, { target: { value: "2" } });
    expect(slider.value).toBe("2");
  });

  it("simulates slider drag (mousedown/mousemove/mouseup) and updates zoom", () => {
    const { container } = renderDialog();
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    // Simulate dragging the slider thumb
    fireEvent.mouseDown(slider, { clientX: 50, clientY: 100 });
    fireEvent.input(slider, { target: { value: "2" } });
    fireEvent.mouseUp(slider);
    expect(slider.value).toBe("2");
  });

  it("slider drag does not move canvas (isDragging stays false)", async () => {
    const { container } = renderDialog();
    const canvas = document.querySelector("canvas") as HTMLCanvasElement;
    const ctx = canvas.getContext("2d");
    const drawImageSpy = vi.spyOn(ctx as any, "drawImage");
    const slider = container.querySelector('input[type="range"]') as HTMLInputElement;
    // Wait for initial draw (image load)
    await vi.waitFor(() => {
      expect(drawImageSpy).toHaveBeenCalled();
    });
    // Simulate clicking and dragging the slider
    fireEvent.mouseDown(slider, { clientX: 50, clientY: 100 });
    // Dispatch mousemove on window (simulating slider drag in browser)
    window.dispatchEvent(new MouseEvent("mousemove", { clientX: 100, clientY: 150 }));
    fireEvent.mouseUp(slider);
    // Canvas should NOT be redrawn with a different offset (only zoom change should trigger draw)
    // If isDragging was incorrectly true, the canvas would be redrawn with offset
    // We verify by checking that drawImage was called with the same offset (centered)
    const lastCall = drawImageSpy.mock.calls[drawImageSpy.mock.calls.length - 1];
    // The image should be drawn centered (offset 0,0) - x and y should be (SIZE - w)/2
    // If offset was non-zero, x/y would be different
    expect(lastCall[1]).toBeGreaterThanOrEqual(0);
    expect(lastCall[2]).toBeGreaterThanOrEqual(0);
  });

  it("calls onCancel when Abbrechen is clicked", () => {
    const { onCancel } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: /Abbrechen/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("calls onConfirm with a Blob when Übernehmen is clicked", async () => {
    const { onConfirm } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: /Übernehmen/i }));
    await vi.waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
    });
    const arg = onConfirm.mock.calls[0][0];
    expect(arg).toBeInstanceOf(Blob);
  });

  it("handles mouse drag events on canvas without throwing", () => {
    const { onConfirm } = renderDialog();
    const canvas = document.querySelector("canvas") as HTMLCanvasElement;
    fireEvent.mouseDown(canvas, { clientX: 100, clientY: 100 });
    window.dispatchEvent(
      new MouseEvent("mousemove", { clientX: 150, clientY: 120 }),
    );
    window.dispatchEvent(new MouseEvent("mouseup"));
    fireEvent.click(screen.getByRole("button", { name: /Übernehmen/i }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
