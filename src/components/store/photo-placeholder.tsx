import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Neutral stand-in for a product that has no photo yet (WS-003). It never shows
// a picture of something else. Fills its nearest positioned parent.
// `compact` drops the caption for small thumbnails.
export function PhotoPlaceholder({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span
      data-photo-placeholder
      className={cn("absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper-2 text-ink-soft", className)}
    >
      <ImageIcon aria-hidden className={compact ? "h-5 w-5 opacity-60" : "h-8 w-8 opacity-60"} />
      <span className={compact ? "sr-only" : "px-3 text-center text-xs font-medium"}>Photo coming soon</span>
    </span>
  );
}
