import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProducts } from "@/lib/catalog/queries";
import { hasSupabase, isPlayEnabled } from "@/lib/env";
import { toStageProducts } from "@/lib/play/stage";
import { PlayExperience } from "@/components/play/play-experience";

// Experimental, opt-in route — keep it out of search indexes.
export const metadata: Metadata = {
  title: "Play — build your basket",
  description: "A playful, drag-and-drop way to collect WriteSpace stationery into your basket.",
  robots: { index: false, follow: false },
};

export const revalidate = 60;

export default async function PlayPage() {
  if (!isPlayEnabled()) notFound();

  const { products } = await getProducts({ inStock: true, sort: "newest" });
  const stage = toStageProducts(products, 8);

  return <PlayExperience products={stage} cartEnabled={hasSupabase()} />;
}
