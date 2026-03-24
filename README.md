# Palette Thief

A minimal web app that extracts dominant color palettes from any image using the median cut algorithm. Built with Next.js, TypeScript, and Tailwind CSS.

## Features

- **Drag & drop** or click to upload any image (PNG, JPG, GIF, WebP)
- **Median cut color quantization** runs entirely in the browser via the Canvas API
- **Adjustable palette size** from 4 to 16 colors with a slider
- **Click any swatch** to copy its hex code to the clipboard
- **Export formats:**
  - CSS custom properties
  - Tailwind CSS config
  - JSON
- Dark UI so extracted colors stand out

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## How It Works

1. The uploaded image is drawn onto a hidden `<canvas>` element scaled down for performance.
2. Pixel data is sampled and fed into a recursive median cut algorithm (`src/lib/color-extractor.ts`).
3. The algorithm splits the color space along the channel with the widest range, producing buckets of similar pixels.
4. Each bucket is averaged to produce a single representative color.
5. Near-duplicate colors are filtered out and the palette is displayed as interactive swatches.

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router)
- TypeScript
- Tailwind CSS
- Canvas API

## License

MIT
