import type { Metadata } from "next";
import { ContentPage } from "@/components/common/ContentPage";
import { GestureGuide } from "@/components/common/GestureGuide";
import { HOW } from "@/i18n/pages";

export const metadata: Metadata = { title: "How It Works" };
export default function Page() {
  return (
    <ContentPage content={HOW}>
      <GestureGuide />
    </ContentPage>
  );
}
