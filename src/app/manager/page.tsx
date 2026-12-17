import { requireRole } from "@/server/session";
import { reviewService } from "@/server/services";
import { LogoutButton, TeamList } from "@/components/manager";

export const dynamic = "force-dynamic";

export default async function ManagerDashboardPage() {
  const session = await requireRole("manager");
  const now = new Date();
  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;
  const currentMonthLabel = now.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const rawMembers = await reviewService.teamStatus(session.userId, currentMonth);
  const members = rawMembers.map(({ employee, review }) => ({
    id: employee.id,
    name: employee.name,
    username: employee.username,
    reviewedThisMonth: review !== null,
    latestReview: review,
  }));

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#4ECCA3]">
            Crystal Group · Manager Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#EEEEEE]">
            Team Check-ins — {currentMonthLabel}
          </h1>
        </div>
        <LogoutButton />
      </header>

      <TeamList members={members} currentMonthLabel={currentMonthLabel} />
    </main>
  );
}