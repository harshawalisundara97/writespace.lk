import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// Neutral stand-in for a product or advert that has no photo yet (WS-003).
// Never swap this for a stock picture: shoppers read it as the real item.
// Fills its nearest positioned parent; `compact` hides the caption on small tiles.
export function PhotoPlaceholder({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <span
      data-photo-placeholder
      className={cn("absolute inset-0 flex flex-col items-center justify-center gap-2 bg-paper-2 p-2 text-center text-ink-soft", className)}
    >
      <ImageIcon aria-hidden className={cn("shrink-0 opacity-50", compact ? "h-5 w-5" : "h-8 w-8")} />
      <span className={compact ? "sr-only" : "text-xs"}>Photo coming soon</span>
    </span>
  );
}
