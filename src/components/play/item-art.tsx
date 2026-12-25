import { PhotoPlaceholder } from "@/components/store/photo-placeholder";
import { cutoutFor } from "@/lib/play/cutouts";
import { cn } from "@/lib/utils";

/**
 * A product as an object rather than a card: its cut-out photo when we have one,
 * otherwise its ordinary photo as a print, otherwise the neutral placeholder.
 * Fills the height of its parent. `named` writes the name on a photoless item,
 * so it can still be told apart inside the bag.
 */
export function ItemArt({ name, imageUrl, named = false, className }: {
  name: string; imageUrl: string | null; named?: boolean; className?: string;
}) {
  const cutout = cutoutFor(imageUrl);
  if (cutout) {
    // eslint-disable-next-line @next/next/no-img-element -- small pre-sized file, moved every frame
    return <img src={cutout} alt="" draggable={false} className={cn("pointer-events-none h-full w-auto max-w-full object-contain object-bottom", className)} />;
  }
  return (
    <span className={cn("pointer-events-none relative block aspect-[3/4] h-full max-w-full overflow-hidden rounded-lg bg-white shadow-card", className)}>
      {imageUrl ? (
        <span className="absolute inset-1.5 bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(${JSON.stringify(imageUrl)})` }} />
      ) : named ? (
        <span className="absolute inset-0 border-t-8 border-brand/30 bg-paper-2 px-1.5 pt-1.5 text-left text-[11px] font-medium leading-tight text-ink">
          <span className="line-clamp-4">{name}</span>
        </span>
      ) : (
        <PhotoPlaceholder />
      )}
    </span>
  );
}
