// Background-free versions of WriteSpace's own product photos, for /play.
// Made from product-photos/cutouts-png; matched to a product by photo filename.
const CUTOUTS = new Set([
  "atlas-a5-exercise-book-160-pages-square-ruled",
  "atlas-a5-exercise-book-200-pages-ruled",
  "atlas-colour-pens-6",
  "atlas-colour-sparx-colour-pencils-12",
  "atlas-colour-sparx-colour-pencils-24",
  "atlas-play-palz-mind-buddies-alphabet-english",
  "atlas-precision-mathematical-instruments",
  "atlas-smart-cut-scissors",
  "atlas-sunflower-hb-pencils",
  "chemifix-general-purpose-adhesive-250g",
  "faber-castell-colour-pencils-12",
  "mango-fine-liner-12",
  "mango-textliter-highlighter",
  "maped-blackpeps-auto-mechanical-pencil",
  "maped-colorpeps-duo-colors-24-pencils-48-colours",
  "maped-compass-set-9-pcs",
  "maped-kids-scissors",
  "maped-neon-compass",
  "promate-notetaker-a4-80-pages",
  "promate-spiralpad-b5-100-pages-lime",
  "promate-thinkbook-royaux-notebook",
]);

/** The cut-out for a product photo URL, or null when we don't have one. */
export function cutoutFor(imageUrl: string | null): string | null {
  const name = imageUrl?.split(/[?#]/)[0].split("/").pop()?.replace(/\.\w+$/, "");
  return name && CUTOUTS.has(name) ? `/images/products/cutouts/${name}.webp` : null;
}
