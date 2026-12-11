import type { Metadata } from "next";
import { ContentPage } from "@/components/common/ContentPage";
import { ABOUT } from "@/i18n/pages";

export const metadata: Metadata = { title: "About ATELIER" };
export default function Page() {
  return <ContentPage content={ABOUT} />;
}
