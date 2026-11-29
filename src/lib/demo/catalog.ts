import type { DemoCatalog } from "./catalog-types";
import { sampleCatalog } from "./catalogs/sample";

// Which demo catalogue the demo-mode site shows (RCAT-01). Server env DEMO_CATALOG,
// read once at module load; unknown or unset -> "sample". Only used when Supabase
// isn't configured (hasSupabase() false), so it can never affect real data.

const CATALOGS: Record<string, DemoCatalog> = { sample: sampleCatalog };

export const DEMO_CATALOG_NAMES = Object.keys(CATALOGS);

export function demoCatalogName(value: string | undefined = process.env.DEMO_CATALOG): string {
  const v = value?.trim().toLowerCase();
  return v && v in CATALOGS ? v : "sample";
}

export function getDemoCatalog(name?: string): DemoCatalog {
  return CATALOGS[demoCatalogName(name)];
}
