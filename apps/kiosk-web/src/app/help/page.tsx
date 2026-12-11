import type { Metadata } from "next";
import { ContentPage } from "@/components/common/ContentPage";
import { ContactForm } from "@/components/common/ContactForm";
import { HELP } from "@/i18n/pages";

export const metadata: Metadata = { title: "Help & Support" };
export default function Page() {
  return <ContentPage content={HELP} footer={<ContactForm />} />;
}
