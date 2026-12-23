import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

// jsdom does not implement HTMLCanvasElement.prototype.toBlob. Mock it so
// components that use canvas.toBlob (e.g. ImageCropDialog) can be tested.
const mockToBlob = vi.fn((callback: (blob: Blob | null) => void) => {
  callback(new Blob(["dummy"], { type: "image/png" }));
});
Object.defineProperty(HTMLCanvasElement.prototype, "toBlob", {
  value: mockToBlob,
  writable: true,
  configurable: true,
});

// jsdom does not implement HTMLCanvasElement.prototype.getContext("2d").
// Mock it so canvas drawing (e.g. ImageCropDialog) can be tested.
const mockContext2D = {
  clearRect: vi.fn(),
  drawImage: vi.fn(),
  fillRect: vi.fn(),
  fillText: vi.fn(),
  save: vi.fn(),
  restore: vi.fn(),
  translate: vi.fn(),
  scale: vi.fn(),
  rotate: vi.fn(),
  beginPath: vi.fn(),
  closePath: vi.fn(),
  moveTo: vi.fn(),
  lineTo: vi.fn(),
  stroke: vi.fn(),
  fill: vi.fn(),
  arc: vi.fn(),
  rect: vi.fn(),
  clip: vi.fn(),
  createImageData: vi.fn(),
  getImageData: vi.fn(),
  putImageData: vi.fn(),
  setTransform: vi.fn(),
  resetTransform: vi.fn(),
  globalAlpha: 1,
  globalCompositeOperation: "source-over",
  fillStyle: "",
  strokeStyle: "",
  lineWidth: 1,
  font: "",
  textAlign: "",
  textBaseline: "",
};
Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
  value: vi.fn(() => mockContext2D),
  writable: true,
  configurable: true,
});

// jsdom does not load images from data URIs. Mock the Image constructor so
// that onload fires asynchronously when src is set, allowing canvas drawing
// to be tested.
vi.stubGlobal("Image", class {
  crossOrigin = "";
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  width = 100;
  height = 100;
  private _src = "";
  set src(value: string) {
    this._src = value;
    setTimeout(() => this.onload?.(), 0);
  }
  get src() {
    return this._src;
  }
});
