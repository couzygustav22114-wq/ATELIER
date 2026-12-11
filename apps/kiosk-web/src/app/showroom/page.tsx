import type { Metadata } from "next";
import { ShowroomHub } from "@/features/showroom/components/ShowroomHub";

export const metadata: Metadata = { title: "3D Showroom" };

export default function ShowroomPage() {
  return <ShowroomHub />;
}
