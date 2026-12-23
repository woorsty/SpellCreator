import React, { useState, useRef, useEffect, useCallback } from "react";

type ImageCropDialogProps = {
  src: string;
  onConfirm: (blob: Blob) => void;
  onCancel: () => void;
};

export function ImageCropDialog({ src, onConfirm, onCancel }: ImageCropDialogProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });
  const isDragging = useRef(false);
  const SIZE = 256;

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imgRef.current = img;
      draw();
    };
    img.src = src;
    return () => {
      img.onload = null;
    };
  }, [src]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, SIZE, SIZE);
    const scale = zoom * (SIZE / Math.min(img.width, img.height));
    const w = img.width * scale;
    const h = img.height * scale;
    const x = (SIZE - w) / 2 + offset.x;
    const y = (SIZE - h) / 2 + offset.y;
    ctx.drawImage(img, x, y, w, h);
  }, [zoom, offset]);

  useEffect(() => {
    draw();
  }, [draw]);

  // ---------------------------------------------------------------------------
  // Mouse drag: window listeners are always attached so there is no gap
  // between mousedown and the first mousemove. The isDragging ref guards
  // against firing when no drag is active. The slider has its own
  // onMouseDown with stopPropagation + preventDefault so it never triggers
  // the canvas drag.
  // ---------------------------------------------------------------------------
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    isDragging.current = true;
    dragStart.current = { x: e.clientX, y: e.clientY, ox: offset.x, oy: offset.y };
  }, [offset]);

  const handleWindowMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current) return;
    setOffset({
      x: dragStart.current.ox + (e.clientX - dragStart.current.x),
      y: dragStart.current.oy + (e.clientY - dragStart.current.y),
    });
  }, []);

  const handleWindowMouseUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleWindowMouseMove);
    window.addEventListener("mouseup", handleWindowMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleWindowMouseMove);
      window.removeEventListener("mouseup", handleWindowMouseUp);
    };
  }, [handleWindowMouseMove, handleWindowMouseUp]);

  // ---------------------------------------------------------------------------
  // Touch drag: same pattern as mouse, with preventDefault to stop scrolling.
  // ---------------------------------------------------------------------------
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    e.preventDefault();
    const touch = e.touches[0];
    isDragging.current = true;
    dragStart.current = { x: touch.clientX, y: touch.clientY, ox: offset.x, oy: offset.y };
  }, [offset]);

  const handleWindowTouchMove = useCallback((e: TouchEvent) => {
    if (!isDragging.current) return;
    e.preventDefault();
    const touch = e.touches[0];
    setOffset({
      x: dragStart.current.ox + (touch.clientX - dragStart.current.x),
      y: dragStart.current.oy + (touch.clientY - dragStart.current.y),
    });
  }, []);

  const handleWindowTouchEnd = useCallback(() => {
    isDragging.current = false;
  }, []);

  useEffect(() => {
    window.addEventListener("touchmove", handleWindowTouchMove, { passive: false });
    window.addEventListener("touchend", handleWindowTouchEnd);
    return () => {
      window.removeEventListener("touchmove", handleWindowTouchMove);
      window.removeEventListener("touchend", handleWindowTouchEnd);
    };
  }, [handleWindowTouchMove, handleWindowTouchEnd]);

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) onConfirm(blob);
    }, "image/png");
  };

  return (
    <div
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="bg-surface p-4 rounded max-w-md w-full space-y-3">
        <h3 className="font-serif font-bold text-text">Bild zuschneiden</h3>
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="border border-border rounded cursor-move mx-auto block select-none touch-none"
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
        />
        <div className="space-y-1">
          <label className="text-sm text-text-muted">Zoom</label>
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onInput={(e) => setZoom(Number((e.target as HTMLInputElement).value))}
            onMouseDown={(e) => e.stopPropagation()}
            onDragStart={(e) => e.preventDefault()}
            className="w-full"
          />
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="px-3 py-1.5 text-sm rounded border border-border text-text">
            Abbrechen
          </button>
          <button type="button" onClick={handleConfirm} className="px-3 py-1.5 text-sm rounded bg-primary text-white">
            Übernehmen
          </button>
        </div>
      </div>
    </div>
  );
}
