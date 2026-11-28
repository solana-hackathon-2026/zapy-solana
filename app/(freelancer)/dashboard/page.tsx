import { connection } from "next/server";
import { loadDashboard } from "@/lib/dashboard/data";
import { HomeView } from "./home-view";

export default async function Page() {
  await connection();
  return <HomeView dashboard={await loadDashboard()} />;
}
