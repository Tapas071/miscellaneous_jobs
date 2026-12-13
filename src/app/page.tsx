import { redirect } from "next/navigation";
import DashboardPage from "@/app/dashboard/page";
import { getCurrentSession } from "@/lib/auth-session";

export default async function HomePage() {
  const session = await getCurrentSession();
  if (!session) redirect("/sign-in");

  return <DashboardPage />;
}
