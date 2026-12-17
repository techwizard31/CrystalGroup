import { requireRole } from "@/server/session";
import { growthCoachService, reviewService } from "@/server/services";
import { GrowthPlan, Timeline } from "@/components/employee";
import { LogoutButton } from "@/components/manager";

export const dynamic = "force-dynamic";

export default async function EmployeeDashboardPage() {
  const session = await requireRole("employee");

  // Employee ID always comes from the session cookie, never from the URL.
  const [reviews, focusAreas] = await Promise.all([
    reviewService.history(session.userId),
    growthCoachService.latestPlan(session.userId),
  ]);

  return (
    <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#4ECCA3]">
            Crystal Group · Employee Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#EEEEEE]">
            My Performance & Growth
          </h1>
        </div>
        <LogoutButton />
      </header>

      <GrowthPlan focusAreas={focusAreas} allowToggle />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#EEEEEE]">
          Monthly Review History
        </h2>
        <Timeline reviews={reviews} />
      </section>
    </main>
  );
}