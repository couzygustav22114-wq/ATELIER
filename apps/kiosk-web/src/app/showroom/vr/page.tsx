import type { Metadata } from "next";
import { VrHub } from "@/features/showroom/components/VrHub";

export const metadata: Metadata = { title: "View in VR" };

export default function ShowroomVrPage() {
  return <VrHub />;
}
