import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/catalog/queries";
import { hasSupabase, isPlayEnabled } from "@/lib/env";
import { getCartLines } from "@/lib/cart/actions";
import { toStageProducts } from "@/lib/play/stage";
import { PlayExperience } from "@/components/play/play-experience";

// Experimental, opt-in route — keep it out of search indexes.
export const metadata: Metadata = {
  title: "Play — pack your bag",
  description: "A playful, drag-and-drop way to collect WriteSpace stationery into your bag.",
  robots: { index: false, follow: false },
};

export const revalidate = 60;

export default async function PlayPage() {
  if (!isPlayEnabled()) notFound();

  // The bag opens with whatever is already in the shopper's cart.
  const [{ products }, cartLines] = await Promise.all([
    getProducts({ inStock: true, sort: "newest" }),
    getCartLines(),
  ]);
  const stage = toStageProducts(products, 8);

  return <PlayExperience products={stage} cartLines={cartLines} cartEnabled={hasSupabase()} />;
}
