import { Suspense } from "react";
import HomeWithFilters from "../components/HomeWithFilters";
import HomeContent from "../components/HomeContent";
import { loadHomeJobs } from "../lib/homeJobs";

// The home page is built on the server with the real job list, then kept for up to 60 seconds,
// so it opens fast and Google sees the jobs. A job the team publishes shows here within a minute.
export const revalidate = 60;

export default async function Home() {
  const { jobs, source } = await loadHomeJobs();
  return (
    // The fallback is what the server sends: the full, unfiltered list. Link filters
    // (?visa=1, ?cert=...) are read in the browser by HomeWithFilters.
    <Suspense fallback={<HomeContent initialJobs={jobs} initialSource={source} />}>
      <HomeWithFilters initialJobs={jobs} initialSource={source} />
    </Suspense>
  );
}
