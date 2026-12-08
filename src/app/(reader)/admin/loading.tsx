"use client";

import { usePathname } from "next/navigation";
import { ListRows } from "@/components/skeletons";
import { AdminShell } from "./shell";

const sections = ["users", "novels", "genres", "credits", "promotions", "reviews"] as const;

export default function Loading() {
  const segment = usePathname().split("/")[2];
  return (
    <AdminShell current={sections.find((section) => section === segment) ?? "dashboard"}>
      <ListRows />
    </AdminShell>
  );
}
