import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Fills its (relative) parent with the product's own photo, or a neutral tile when
 * there isn't one. Never shows a stand-in picture (WS-003). The label is dropped
 * on tiles too small to hold it.
 */
export function ProductPhoto({ url, className }: { url?: string | null; className?: string }) {
  if (url) {
    return <div className={cn("absolute inset-0 bg-cover bg-center", className)} style={{ backgroundImage: `url("${url}")` }} />;
  }
  return (
    <div className={cn("@container absolute inset-0 grid place-content-center justify-items-center gap-2 bg-paper-2 p-2 text-center text-ink-soft", className)}>
      <ImageIcon aria-hidden strokeWidth={1.5} className="h-6 w-6 @[10rem]:h-8 @[10rem]:w-8" />
      <span className="hidden text-xs @[6rem]:block">Photo coming soon</span>
    </div>
  );
}
