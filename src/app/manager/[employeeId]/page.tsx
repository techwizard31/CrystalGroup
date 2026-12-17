import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/server/session";
import { growthCoachService, reviewService } from "@/server/services";
import { LogoutButton, ReviewForm } from "@/components/manager";
import { GrowthPlan, Timeline } from "@/components/employee";
import { Icon } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function ManagerEmployeePage({
  params,
}: {
  params: Promise<{ employeeId: string }>;
}) {
  const session = await requireRole("manager");
  const { employeeId } = await params;

  const data = await reviewService.teamMemberHistory(
    session.userId,
    employeeId,
  );
  if (!data) {
    notFound();
  }

  const focusAreas = await growthCoachService.latestPlan(employeeId);
  const now = new Date();
  const defaultMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}-01`;

  return (
    <main className="mx-auto max-w-5xl px-6 py-8 space-y-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/manager"
            className="inline-flex items-center gap-1 text-sm text-[#4ECCA3] hover:underline"
          >
            <Icon name="arrow_back" /> Back to team
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-[#EEEEEE]">
            {data.employee.name}
          </h1>
          <p className="text-sm text-[#EEEEEE]/60">@{data.employee.username}</p>
        </div>
        <LogoutButton />
      </header>

      <ReviewForm
        employeeId={data.employee.id}
        employeeName={data.employee.name}
        defaultMonth={defaultMonth}
      />

      <GrowthPlan
        focusAreas={focusAreas}
        allowToggle={false}
        employeeIdForRetry={data.employee.id}
      />

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-[#EEEEEE]">Past Reviews</h2>
        <Timeline reviews={data.reviews} />
      </section>
    </main>
  );
}