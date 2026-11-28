"use client";

import { useParams } from "next/navigation";
import { ShopDetails } from "@/features/shops/shop-details";

export default function ShopDetailsPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  return <ShopDetails id={id} />;
}
