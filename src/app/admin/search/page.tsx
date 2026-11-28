import { getSearchInsights } from "@/lib/admin/search-queries";
import { requirePerm } from "@/lib/auth/guards";
import { SearchInsights } from "@/components/admin/search-insights";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminSearchPage() {
  await requirePerm("products:write");
  const { misses, synonyms } = await getSearchInsights();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Search"
        description="What shoppers searched for and found nothing, and the synonyms that map their words to your catalogue."
      />
      <SearchInsights misses={misses} synonyms={synonyms} />
    </div>
  );
}
