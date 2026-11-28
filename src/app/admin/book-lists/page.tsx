import { getAdminBookLists } from "@/lib/admin/book-list-queries";
import { getAdminProducts } from "@/lib/admin/catalog-queries";
import { requirePerm } from "@/lib/auth/guards";
import { BookListsManager } from "@/components/admin/book-lists-manager";
import { PageHeader } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminBookListsPage() {
  await requirePerm("products:write");
  const [lists, products] = await Promise.all([getAdminBookLists(), getAdminProducts()]);
  return (
    <div className="space-y-6">
      <PageHeader
        title="School book lists"
        description="Save each school's stationery list per grade and year. Paste the list, check the matched products, then publish."
      />
      <BookListsManager lists={lists} products={products} />
    </div>
  );
}
