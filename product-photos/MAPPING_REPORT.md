# WriteSpace — real product photo extraction (review)

Date: 2026-11-29. Source: 17 supermarket photos (WhatsApp, 1200×1600), copied unchanged to `originals/` as P01–P17
(byte-identical to the zip). Nothing here is linked to a product record yet; the catalogue's 6 sample products
(DooWrite / Inkwell / PaperCo / ArtLab / DeskLife) are fictional and match none of these photos.

## Method
Apple Vision subject cut-out (on-device, no new dependency) on a crop of each product → mask clipped to the product's
outline to drop hands, hooks and neighbouring packs → flat books straightened from their 4 detected corners → centred
at 80% on a square white canvas with a soft drop shadow → WebP (q84). No pixels repainted or generated; colours untouched.
Canvas: 1200×1200 where the product was ≥720 px in the photo, else 800×800 (to avoid heavy upscaling).

Folders: `originals/` (untouched) · `cutouts-png/` (transparent, tight, source resolution) · `../public/images/products/`
(web WebP, 21 files, 1.1 MB total) · `review/` (5 below-standard images, PNG + WebP) · `contact-sheet.jpg`,
`contact-sheet-review.jpg`.

Photo key: P01 08.59.30 · P02 08.59.32 · P03 08.59.33 (1) · P04 08.59.33 (2) · P05 08.59.33 · P06 08.59.34 (1) ·
P07 08.59.34 · P08 08.59.35 (1) · P09 08.59.35 · P10 08.59.36 (1) · P11 08.59.36 (2) · P12 08.59.36 · P13 08.59.37 (1) ·
P14 08.59.37 · P15 08.59.38 (1) · P16 08.59.38 · P17 08.59.39 (all "WhatsApp Image 2026-11-29 at …jpeg").

## Approved for web (public/images/products/*.webp)
Catalogue match = none for all (no existing record). Status = ready, not assigned to any product.

| File | Product | Brand | Size/count (as printed) | Photo | Src px | Web | Notes |
|---|---|---|---|---|---|---|---|
| atlas-play-palz-mind-buddies-alphabet-english | Play Palz Mind Buddies Alphabet (English) flash cards | Atlas | 3+ | P10 | 624×949 | 1200 | Hand removed; hang hole made transparent |
| promate-notetaker-a4-80-pages | Notetaker notebook | ProMate | A4, 80 pages, 70 gsm | P11 | 903×1284 | 1200 | Hand removed; straightened; natural cover glare kept |
| atlas-a5-exercise-book-160-pages-square-ruled | A5 Ex Book (seahorse cover) | Atlas | A5, 160 pages, square ruled | P14 (also P13) | 775×1066 | 1200 | Hand removed; straightened |
| atlas-a5-exercise-book-200-pages-ruled | A5 Ex Book (sports cover) | Atlas | A5, 200 pages, ruled | P15 | 808×1139 | 1200 | Hand removed; straightened |
| promate-thinkbook-royaux-notebook | ThinkBook Royaux notebook | ProMate | not printed | P16 | 745×1035 | 1200 | Shrink-wrap glare is strong (real) — consider a re-shoot |
| promate-spiralpad-b5-100-pages-lime | Spiralpad (lime) | ProMate | B5, 100 pages, feint single ruled 8 mm | P17 | 870×1200 | 1200 | Hand removed; straightened |
| chemifix-general-purpose-adhesive-250g | General purpose adhesive | Chemifix | 250 g (shelf tag) | P12 | 303×678 | 800 | Sides trimmed slightly to drop neighbouring bottles; shrink film on cap is real |
| maped-colorpeps-duo-colors-24-pencils-48-colours | Color'Peps Duo Colors wood dual-colour pencils | Maped | 24 pencils = 48 colours | P03 | 565×657 | 800 | Display hook visible in the hang slot at top (left as is) |
| atlas-colour-pens-6 | Colour Pens | Atlas | 6 | P03 | 313×589 | 800 | |
| mango-fine-liner-12 | Fine Liner pens | Mango | 12 | P02 (also P05) | 337×478 | 800 | Bag's own hanger kept |
| maped-kids-scissors | Kids scissors | Maped | not legible | P02 | 163×393 | 800 | Soft (small in photo) |
| mango-textliter-highlighter | Textliter fluorescent highlighter | Mango | not legible | P02 | 145×427 | 800 | Soft (small in photo) |
| maped-blackpeps-auto-mechanical-pencil | Black'Peps Auto mechanical pencil | Maped | not legible | P05 | 150×409 | 800 | Soft |
| atlas-smart-cut-scissors | Smart Cut scissors | Atlas | — | P05 | 208×447 | 800 | |
| maped-neon-compass | NEON compass | Maped | — | P05 | 163×423 | 800 | Soft |
| atlas-precision-mathematical-instruments | Precision mathematical instruments | Atlas | not legible | P06 | 166×396 | 800 | Soft |
| maped-compass-set-9-pcs | Compass set | Maped | 9 pcs | P06 | 153×368 | 800 | Soft; right edge trimmed to drop neighbour |
| atlas-sunflower-hb-pencils | Sunflower HB pencils | Atlas | HB, count not visible | P08 | 146×500 | 800 | Front pack only (stack behind removed) |
| faber-castell-colour-pencils-12 | Colour pencils | Faber-Castell | 12 | P08 (also P09) | 160×507 | 800 | Soft |
| atlas-colour-sparx-colour-pencils-24 | Colour Sparx colour pencils | Atlas | 24 | P08 (also P09) | 186×485 | 800 | Box side panel and hook tip in hang slot visible |
| atlas-colour-sparx-colour-pencils-12 | Colour Sparx colour pencils | Atlas | 12 | P09 | 174×416 | 800 | Front pack only |

"Soft" = under ~220 px wide in the original photo; looks fine as a card thumbnail, blurry when zoomed on the product page.

## Manual review (product-photos/review/, not in public/)
| File | Product | Photo | Reason |
|---|---|---|---|
| maped-advanced-scissors | Maped Advanced scissors | P02 | Overlapped by other packs and a second pair of scissors |
| thefullstop-paint-brush-set | Thefullstop paint brushes | P02 | Washed out by light; low contrast; packs behind |
| maped-blackpeps-pencils-2b-12 | Maped Black'Peps 2B ×12 | P06 | Only ~100 px wide in the photo — too low resolution |
| maped-blackpeps-pencils-hb-12 | Maped Black'Peps HB ×12 | P06 | Only ~93 px wide — too low resolution |
| maped-colorpeps-innovation-colour-pencils-12 | Maped Color'Peps Innovation ×12 | P09 | Hook crosses the pack; rotated; overlapped by neighbour |

## Not extracted (behind rails, stacked, cropped or brand not visible)
Atlas: Mini Stapler, Stapler, Punch AT-9952, Glue 50 ml / mid-size, Liquid Glu, Binder Glu, WhiteX correction pen,
Colour Pens 12, eraser/sharpener packs, whiteboard markers, "art & craft" pencils (name not visible) ·
Mango: Colouring Pastels 24 and 12, Whiteboard markers 12, White-Out correction tape · Homerun Pastels 24 and 12 ·
Maped: Fluo'Peps highlighter boxes ×12, Study compass, Color'Peps ×12 (second design), coloured pencil boxes ×12 ·
Platignum Water Colouring Pens 12 · Faber-Castell 12 (second design) · ProMate spiral notebooks on shelf ·
Acron water colour tubes · paint brushes 1" / 1½" · tape dispenser (no brand) · bear pencil set (no brand).
Mango tennis balls (P07) excluded — not stationery. A close, straight-on photo of each would make them usable.

## Proposed categories and school packs (for client confirmation)
Listed per product in `review-sheet.html` and `client-product-info-sheet.csv`; same as
[docs/REAL_CATALOG_PREVIEW_PLAN.md](../docs/REAL_CATALOG_PREVIEW_PLAN.md). Writing & Pens 5 · Notebooks & Paper 5 ·
Art & Craft 4 · Kids Corner 2 · Office & Desk 5.

## QA (2026-11-29)
All 21 web images: WebP, square (6 at 1200×1200, 15 at 800×800), 13–161 KB (1.1 MB total), pure-white corners,
product centred (±0.3% horizontally) and filling 82–83% of the long side. Transparent PNGs: RGBA, 80–100% opaque area.
Served as `image/webp` by the dev server at `/images/products/<file>.webp` — the root-relative form the product schema
and the demo-catalogue integrity test (`tests/unit/demo-catalog.test.ts`) accept.
