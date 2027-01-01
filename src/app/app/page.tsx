import type { Metadata } from "next";
import { PlannerApp } from "@/components/planner/PlannerApp";

export const metadata: Metadata = { title: "오늘의 플래너" };

export default function Page() {
  return <PlannerApp />;
}
