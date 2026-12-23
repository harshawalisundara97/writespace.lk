import { hasSupabase } from "@/lib/env";

// Shown on every storefront page while the shop runs on sample data (WS-003).
// Disappears by itself once a real database is connected.
export function PreviewBanner() {
  if (hasSupabase()) return null;
  return (
    <p data-preview-banner className="bg-ink px-4 py-2 text-center text-sm font-medium text-paper">
      Preview — sample products and prices
    </p>
  );
}
