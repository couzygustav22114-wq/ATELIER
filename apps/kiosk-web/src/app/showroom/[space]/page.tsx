import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { connection } from "next/server";
import { getSpace, MOVED_SPACES, SPACES } from "@/features/showroom/spaces";
import { listScenes } from "@/features/showroom/sceneFiles";
import { SpaceView } from "@/features/showroom/components/SpaceView";
import { ComingSoon } from "@/features/showroom/components/ComingSoon";

export function generateStaticParams() {
  return [...SPACES.map((s) => ({ space: s.slug })), ...Object.keys(MOVED_SPACES).map((space) => ({ space }))];
}

export async function generateMetadata({ params }: { params: Promise<{ space: string }> }): Promise<Metadata> {
  const { space } = await params;
  return { title: getSpace(space)?.name.en ?? "3D Showroom" };
}

export default async function ShowroomSpacePage({ params }: { params: Promise<{ space: string }> }) {
  // Rendered on each visit, so newly added scene files show up after a refresh.
  // (The public website is built once, with the scenes that are in the repository.)
  if (process.env.NEXT_PUBLIC_SITE !== "pages") await connection();
  const { space: slug } = await params;
  if (MOVED_SPACES[slug]) permanentRedirect(`/showroom/${MOVED_SPACES[slug]}`);
  const space = getSpace(slug);
  if (!space) notFound();
  if (space.status === "soon" || (space.slug !== "university-rooms" && space.slug !== "interior")) return <ComingSoon slug={space.slug} />;
  return <SpaceView slug={space.slug} scenes={listScenes(space.slug)} />;
}
