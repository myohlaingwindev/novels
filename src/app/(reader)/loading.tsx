"use client";

import { usePathname } from "next/navigation";
import { ChapterListSkeleton, ChapterTextSkeleton, NovelGridSkeleton } from "@/components/skeletons";

// One file for every reader page; the address says which shape is coming.
export default function Loading() {
  const path = usePathname();
  if (/^\/novels\/[^/]+\/chapters\//.test(path)) return <ChapterTextSkeleton />;
  if (path === "/" || path === "/library" || path.startsWith("/genres/")) return <NovelGridSkeleton />;
  return <ChapterListSkeleton />;
}
