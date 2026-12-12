"use client";

import NextImage from "next/image";
import { useState, useRef, useCallback, DragEvent, ChangeEvent } from "react";
import {
  ColorInfo,
  extractColors,
  getLuminance,
  formatAsCSSVariables,
  formatAsTailwindConfig,
  formatAsJSON,
} from "@/lib/color-extractor";

export default function Home() {
  const [colors, setColors] = useState<ColorInfo[]>([]);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [colorCount, setColorCount] = useState(8);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const processImage = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        setImagePreview(dataUrl);

        const img = new Image();
        img.onload = () => {
          const canvas = canvasRef.current;
          if (!canvas) return;

          const maxDim = 400;
          const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
          canvas.width = img.width * scale;
          canvas.height = img.height * scale;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const extracted = extractColors(canvas, colorCount);
          setColors(extracted);
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [colorCount]
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith("image/")) {
        processImage(file);
      }
    },
    [processImage]
  );

  const handleFileChange = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) processImage(file);
    },
    [processImage]
  );

  const copyToClipboard = useCallback(
    (format: string) => {
      let text = "";
      switch (format) {
        case "css":
          text = formatAsCSSVariables(colors);
          break;
        case "tailwind":
          text = formatAsTailwindConfig(colors);
          break;
        case "json":
          text = formatAsJSON(colors);
          break;
      }
      navigator.clipboard.writeText(text);
      setCopiedFormat(format);
      setTimeout(() => setCopiedFormat(null), 2000);
    },
    [colors]
  );

  const handleReset = useCallback(() => {
    setColors([]);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white">
      <canvas ref={canvasRef} className="hidden" />

      <div className="max-w-4xl mx-auto px-6 py-16">
        <header className="text-center mb-16">
          <h1 className="text-5xl font-bold tracking-tight mb-3">
            <span className="bg-gradient-to-r from-violet-400 via-pink-400 to-amber-400 bg-clip-text text-transparent">
              Palette Thief
            </span>
          </h1>
          <p className="text-zinc-400 text-lg">
            Extract beautiful color palettes from any image
          </p>
        </header>

        <div
          className={`
            relative border-2 border-dashed rounded-2xl p-12 text-center cursor-pointer
            transition-all duration-300 mb-12
            ${
              isDragging
                ? "border-violet-400 bg-violet-400/5 scale-[1.02]"
                : "border-zinc-700 hover:border-zinc-500 hover:bg-zinc-900/50"
            }
          `}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />

          {imagePreview ? (
            <div className="flex flex-col items-center gap-6">
              <NextImage
                src={imagePreview}
                alt="Uploaded"
                width={400}
                height={256}
                unoptimized
                className="h-auto max-h-64 w-auto rounded-xl shadow-2xl object-contain"
              />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleReset();
                }}
                className="text-sm text-zinc-400 hover:text-white transition-colors underline underline-offset-4"
              >
                Upload a different image
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-zinc-800 flex items-center justify-center">
                <svg
                  className="w-8 h-8 text-zinc-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                  />
                </svg>
              </div>
              <div>
                <p className="text-zinc-300 font-medium text-lg">
                  Drop an image here or click to upload
                </p>
                <p className="text-zinc-500 text-sm mt-1">
                  PNG, JPG, GIF, WebP supported
                </p>
              </div>
            </div>
          )}
        </div>

        {imagePreview && (
          <div className="flex items-center justify-center gap-4 mb-8">
            <label className="text-zinc-400 text-sm">Colors:</label>
            <input
              type="range"
              min={4}
              max={16}
              value={colorCount}
              onChange={(e) => {
                const newCount = parseInt(e.target.value);
                setColorCount(newCount);
                if (canvasRef.current) {
                  const extracted = extractColors(canvasRef.current, newCount);
                  setColors(extracted);
                }
              }}
              className="w-32 accent-violet-400"
            />
            <span className="text-zinc-300 text-sm font-mono w-6 text-center">
              {colorCount}
            </span>
          </div>
        )}

        {colors.length > 0 && (
          <section className="space-y-8">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {colors.map((color, index) => {
                const isLight = getLuminance(color.rgb.r, color.rgb.g, color.rgb.b) > 0.5;
                return (
                  <button
                    key={index}
                    className="group relative aspect-square rounded-2xl shadow-lg transition-all duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer"
                    style={{ backgroundColor: color.hex }}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(color.hex);
                      setCopiedFormat(`swatch-${index}`);
                      setTimeout(() => setCopiedFormat(null), 1500);
                    }}
                    title={`Click to copy ${color.hex}`}
                  >
                    <div
                      className={`
                        absolute inset-x-0 bottom-0 p-3 rounded-b-2xl
                        transition-opacity duration-200
                        ${isLight ? "text-zinc-900" : "text-white"}
                      `}
                    >
                      <p className="font-mono text-sm font-semibold tracking-wide uppercase">
                        {color.hex}
                      </p>
                      <p className="font-mono text-xs opacity-60">
                        {color.rgb.r}, {color.rgb.g}, {color.rgb.b}
                      </p>
                    </div>
                    <div
                      className={`
                        absolute inset-0 rounded-2xl flex items-center justify-center
                        opacity-0 group-hover:opacity-100 transition-opacity duration-200
                        ${isLight ? "bg-black/10" : "bg-white/10"}
                      `}
                    >
                      <span
                        className={`text-sm font-medium ${isLight ? "text-zinc-900" : "text-white"}`}
                      >
                        {copiedFormat === `swatch-${index}` ? "Copied!" : "Click to copy"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="h-16 rounded-2xl overflow-hidden flex shadow-lg">
              {colors.map((color, index) => (
                <div
                  key={index}
                  className="flex-1 transition-all duration-300 hover:flex-[2]"
                  style={{ backgroundColor: color.hex }}
                />
              ))}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-4">
              {[
                { key: "css", label: "Copy as CSS Variables" },
                { key: "tailwind", label: "Copy as Tailwind Config" },
                { key: "json", label: "Copy as JSON" },
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => copyToClipboard(key)}
                  className={`
                    px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                    ${
                      copiedFormat === key
                        ? "bg-green-500/20 text-green-400 border border-green-500/30"
                        : "bg-zinc-800 text-zinc-300 border border-zinc-700 hover:bg-zinc-700 hover:text-white hover:border-zinc-600"
                    }
                  `}
                >
                  {copiedFormat === key ? "Copied!" : label}
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
