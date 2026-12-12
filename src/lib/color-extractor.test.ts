import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractColors,
  formatAsCSSVariables,
  formatAsJSON,
  formatAsTailwindConfig,
  getLuminance,
  type ColorInfo,
} from "./color-extractor.ts";

function fakeCanvas(pixels: number[][]): HTMLCanvasElement {
  const data = new Uint8ClampedArray(pixels.length * 4);
  pixels.forEach(([r, g, b], i) => data.set([r, g, b, 255], i * 4));
  return {
    width: pixels.length,
    height: 1,
    getContext: () => ({ getImageData: () => ({ data }) }),
  } as unknown as HTMLCanvasElement;
}

const sample: ColorInfo[] = [
  { rgb: { r: 255, g: 0, b: 0 }, hex: "#ff0000", count: 10 },
  { rgb: { r: 0, g: 0, b: 255 }, hex: "#0000ff", count: 5 },
];

test("a two-color image gives back those two colors and nothing else", () => {
  const red = Array(300).fill([255, 0, 0]);
  const blue = Array(100).fill([0, 0, 255]);
  const colors = extractColors(fakeCanvas([...red, ...blue]), 4);
  assert.deepEqual(colors.map((c) => c.hex).sort(), ["#0000ff", "#ff0000"]);
});

test("a transparent canvas gives no colors", () => {
  const canvas = {
    width: 1,
    height: 1,
    getContext: () => ({
      getImageData: () => ({ data: new Uint8ClampedArray([10, 20, 30, 0]) }),
    }),
  } as unknown as HTMLCanvasElement;
  assert.deepEqual(extractColors(canvas, 4), []);
});

test("luminance runs from black to white", () => {
  assert.equal(getLuminance(0, 0, 0), 0);
  assert.ok(Math.abs(getLuminance(255, 255, 255) - 1) < 1e-9);
});

test("CSS variables export", () => {
  assert.equal(
    formatAsCSSVariables(sample),
    ":root {\n  --palette-1: #ff0000;\n  --palette-2: #0000ff;\n}"
  );
});

test("Tailwind export lists every hex", () => {
  const out = formatAsTailwindConfig(sample);
  assert.match(out, /'1': '#ff0000'/);
  assert.match(out, /'2': '#0000ff'/);
});

test("JSON export is valid and keyed by position", () => {
  const parsed = JSON.parse(formatAsJSON(sample));
  assert.equal(parsed["color-2"].hex, "#0000ff");
  assert.equal(parsed["color-1"].rgb, "rgb(255, 0, 0)");
});
