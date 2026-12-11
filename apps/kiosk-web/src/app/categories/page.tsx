import type { Metadata } from "next";
import { CategoriesIndex } from "@/features/catalog/components/CategoriesIndex";

export const metadata: Metadata = { title: "Categories" };

export default function CategoriesPage() {
  return <CategoriesIndex />;
}
