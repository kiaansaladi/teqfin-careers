"use client";

import { useSearchParams } from "next/navigation";
import HomeContent from "./HomeContent";

// Reads the link's filters (e.g. /?visa=1) in the browser and hands them to the job list.
export default function HomeWithFilters(props) {
  const params = useSearchParams();
  return <HomeContent {...props} params={params} />;
}
