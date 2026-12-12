# Palette Thief

Drop in an image, steal its colors. A minimal web app that extracts dominant color palettes from any image using the median cut algorithm.

**Live:** https://nataliamw.github.io/palette-thief/

![Palette Thief extracting a palette from a sunset](./docs/screenshot.png)

## What it does

- Drag and drop or click to upload any image (PNG, JPG, GIF, WebP)
- Median cut color quantization runs entirely in your browser via the Canvas API, so the image never leaves your machine
- Adjustable palette size from 4 to 16 colors
- Click any swatch to copy its hex code
- Export as CSS custom properties, Tailwind CSS config or JSON

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run lint
npm run build
```

`npm run build` writes a static site to `out/`. The GitHub Pages workflow sets `PAGES_BASE_PATH=/palette-thief` for it.

## How it works

1. The uploaded image is drawn onto a hidden canvas, scaled down for performance.
2. Pixel data is sampled and fed into a recursive median cut (`src/lib/color-extractor.ts`).
3. Each step splits the colors along the channel with the widest range.
4. Each bucket is averaged into one representative color.
5. Near-duplicate colors are filtered out and the rest become swatches.

## What I would do next

Pick the swatches by how much of the image they cover, not by bucket order, and add a contrast checker for each pair.

## License

MIT
