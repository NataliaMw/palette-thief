export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface ColorInfo {
  rgb: RGB;
  hex: string;
  count: number;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((c) => Math.round(c).toString(16).padStart(2, "0"))
      .join("")
  );
}

function getPixels(canvas: HTMLCanvasElement): RGB[] {
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels: RGB[] = [];

  for (let i = 0; i < imageData.data.length; i += 4) {
    const a = imageData.data[i + 3];
    if (a < 128) continue;
    pixels.push({
      r: imageData.data[i],
      g: imageData.data[i + 1],
      b: imageData.data[i + 2],
    });
  }

  return pixels;
}

function getColorRange(pixels: RGB[]): { channel: "r" | "g" | "b"; range: number } {
  let rMin = 255, rMax = 0;
  let gMin = 255, gMax = 0;
  let bMin = 255, bMax = 0;

  for (const p of pixels) {
    if (p.r < rMin) rMin = p.r;
    if (p.r > rMax) rMax = p.r;
    if (p.g < gMin) gMin = p.g;
    if (p.g > gMax) gMax = p.g;
    if (p.b < bMin) bMin = p.b;
    if (p.b > bMax) bMax = p.b;
  }

  const rRange = rMax - rMin;
  const gRange = gMax - gMin;
  const bRange = bMax - bMin;

  if (rRange >= gRange && rRange >= bRange) return { channel: "r", range: rRange };
  if (gRange >= rRange && gRange >= bRange) return { channel: "g", range: gRange };
  return { channel: "b", range: bRange };
}

function averageColor(pixels: RGB[]): RGB {
  if (pixels.length === 0) return { r: 0, g: 0, b: 0 };

  let rSum = 0, gSum = 0, bSum = 0;
  for (const p of pixels) {
    rSum += p.r;
    gSum += p.g;
    bSum += p.b;
  }

  return {
    r: Math.round(rSum / pixels.length),
    g: Math.round(gSum / pixels.length),
    b: Math.round(bSum / pixels.length),
  };
}

interface ColorBucket {
  pixels: RGB[];
}

function medianCut(pixels: RGB[], depth: number): ColorBucket[] {
  if (depth === 0 || pixels.length === 0) {
    return [{ pixels }];
  }

  const { channel } = getColorRange(pixels);
  pixels.sort((a, b) => a[channel] - b[channel]);

  const mid = Math.floor(pixels.length / 2);
  return [
    ...medianCut(pixels.slice(0, mid), depth - 1),
    ...medianCut(pixels.slice(mid), depth - 1),
  ];
}

function colorDistance(a: RGB, b: RGB): number {
  return Math.sqrt(
    Math.pow(a.r - b.r, 2) + Math.pow(a.g - b.g, 2) + Math.pow(a.b - b.b, 2)
  );
}

function deduplicateColors(colors: ColorInfo[], threshold: number = 30): ColorInfo[] {
  const result: ColorInfo[] = [];

  for (const color of colors) {
    const isDuplicate = result.some(
      (existing) => colorDistance(existing.rgb, color.rgb) < threshold
    );
    if (!isDuplicate) {
      result.push(color);
    }
  }

  return result;
}

export function extractColors(
  canvas: HTMLCanvasElement,
  colorCount: number = 8
): ColorInfo[] {
  const allPixels = getPixels(canvas);
  if (allPixels.length === 0) return [];

  const sampleSize = Math.min(allPixels.length, 50000);
  const step = Math.max(1, Math.floor(allPixels.length / sampleSize));
  const sampledPixels: RGB[] = [];
  for (let i = 0; i < allPixels.length; i += step) {
    sampledPixels.push(allPixels[i]);
  }

  const depth = Math.ceil(Math.log2(colorCount + 4));
  const buckets = medianCut(sampledPixels, depth);

  const colors: ColorInfo[] = buckets
    .filter((b) => b.pixels.length > 0)
    .map((bucket) => {
      const avg = averageColor(bucket.pixels);
      return {
        rgb: avg,
        hex: rgbToHex(avg.r, avg.g, avg.b),
        count: bucket.pixels.length,
      };
    })
    .sort((a, b) => b.count - a.count);

  const unique = deduplicateColors(colors);
  return unique.slice(0, colorCount);
}

export function getLuminance(r: number, g: number, b: number): number {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

export function formatAsCSSVariables(colors: ColorInfo[]): string {
  const lines = [":root {"];
  colors.forEach((color, i) => {
    lines.push(`  --palette-${i + 1}: ${color.hex};`);
  });
  lines.push("}");
  return lines.join("\n");
}

export function formatAsTailwindConfig(colors: ColorInfo[]): string {
  const entries = colors
    .map((color, i) => `      '${i + 1}': '${color.hex}',`)
    .join("\n");

  return `module.exports = {\n  theme: {\n    extend: {\n      colors: {\n        palette: {\n${entries}\n        },\n      },\n    },\n  },\n};`;
}

export function formatAsJSON(colors: ColorInfo[]): string {
  const obj = colors.reduce(
    (acc, color, i) => ({
      ...acc,
      [`color-${i + 1}`]: {
        hex: color.hex,
        rgb: `rgb(${color.rgb.r}, ${color.rgb.g}, ${color.rgb.b})`,
      },
    }),
    {}
  );
  return JSON.stringify(obj, null, 2);
}
