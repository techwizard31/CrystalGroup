import { redirect } from "next/navigation";
import { getSession } from "@/server/session";

// Sends each visitor to the right place for their role.
export default async function HomePage() {
  const session = await getSession();
  if (!session) redirect("/login");
  redirect(session.role === "manager" ? "/manager" : "/employee");
}