import { Suspense } from "react";
import { ShopDetails } from "@/features/shops/shop-details";

async function ShopDetailsBody({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ShopDetails id={id} />;
}

export default function ShopDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">…</p>}>
      <ShopDetailsBody params={params} />
    </Suspense>
  );
}
