"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X, ZoomIn } from "lucide-react";
import type { ProductImage } from "@/lib/types";
import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import { cn } from "@/lib/utils";

// Product photo gallery. Without real photos it shows one neutral "photo coming
// soon" tile — never a stand-in picture (WS-003).
export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const tiles = images.map((img) => ({ url: img.url, alt: img.alt ?? name }));
  const [active, setActive] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);

  if (tiles.length === 0) {
    return (
      <div className="relative aspect-square overflow-hidden rounded-2xl border border-line">
        <PhotoPlaceholder />
      </div>
    );
  }

  const main = tiles[active] ?? tiles[0];

  return (
    <div className="flex flex-col gap-3">
      <motion.button
        layout
        onClick={() => setLightbox(true)}
        onMouseMove={(e) => {
          const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
        className="group relative aspect-square overflow-hidden rounded-2xl border border-line bg-paper-2"
      >
        <div
          className={cn("absolute inset-0 transition-transform duration-500", zoom ? "scale-150" : "scale-100")}
          style={{ backgroundImage: `url("${main.url}")`, backgroundSize: "cover", backgroundPosition: zoom ? `${zoom.x}% ${zoom.y}%` : "center" }}
        />
        <span className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-ink/70 text-paper opacity-0 transition-opacity group-hover:opacity-100">
          <ZoomIn className="h-4 w-4" />
        </span>
      </motion.button>

      <div className="grid grid-cols-4 gap-3">
        {tiles.map((tile, i) => {
          return (
            <button
              key={i}
              onClick={() => setActive(i)}
              className={cn(
                "relative aspect-square overflow-hidden rounded-xl border-2 transition-colors",
                active === i ? "border-brand" : "border-line hover:border-ink/30",
              )}
            >
              <span
                className="absolute inset-0"
                style={{ backgroundImage: `url("${tile.url}")`, backgroundSize: "cover", backgroundPosition: "center" }}
              />
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-6" onClick={() => setLightbox(false)}
          >
            <button aria-label="Close" className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-paper/20 text-paper"><X className="h-5 w-5" /></button>
            <motion.img
              initial={{ scale: 0.95 }} animate={{ scale: 1 }}
              src={main.url} alt={main.alt} className="max-h-[85vh] max-w-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
