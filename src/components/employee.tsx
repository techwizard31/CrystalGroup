"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Icon, Spinner } from "@/components/ui";
import type { FocusArea, Review } from "@/server/interfaces";

function formatMonth(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function Timeline({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-[#EEEEEE]/70">
        No monthly reviews have been submitted yet.
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => {
        const avg = (
          (review.outputQuality + review.attendance + review.teamwork) /
          3
        ).toFixed(1);

        return (
          <Card key={review.id} className="p-5 border border-white/5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-[#EEEEEE]">
                  {formatMonth(review.reviewMonth)}
                </h3>
                <p className="text-xs text-[#EEEEEE]/60">
                  Average score:{" "}
                  <span className="font-semibold text-[#4ECCA3]">{avg}/5</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded bg-[#232931] px-2.5 py-1 text-[#EEEEEE]">
                  Quality:{" "}
                  <strong className="text-[#4ECCA3]">
                    {review.outputQuality}
                  </strong>
                </span>
                <span className="rounded bg-[#232931] px-2.5 py-1 text-[#EEEEEE]">
                  Attendance:{" "}
                  <strong className="text-[#4ECCA3]">
                    {review.attendance}
                  </strong>
                </span>
                <span className="rounded bg-[#232931] px-2.5 py-1 text-[#EEEEEE]">
                  Teamwork:{" "}
                  <strong className="text-[#4ECCA3]">{review.teamwork}</strong>
                </span>
              </div>
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-[#EEEEEE]/90">
              {review.comment}
            </p>
          </Card>
        );
      })}
    </div>
  );
}

export function GrowthPlan({
  focusAreas,
  allowToggle = true,
  employeeIdForRetry,
}: {
  focusAreas: FocusArea[];
  allowToggle?: boolean;
  employeeIdForRetry?: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function toggleStatus(area: FocusArea) {
    setError(null);
    setBusyId(area.id);
    const nextStatus = area.status === "done" ? "pending" : "done";

    try {
      const res = await fetch("/api/growth", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: area.id, status: nextStatus }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error ?? "Could not update status.");
        return;
      }
      router.refresh();
    } finally {
      setBusyId(null);
    }
  }

  async function retryPlan() {
    setError(null);
    setRetrying(true);
    try {
      const res = await fetch("/api/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          employeeIdForRetry ? { employeeId: employeeIdForRetry } : {},
        ),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error ?? "Could not generate growth plan.");
        return;
      }
      router.refresh();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Icon name="trending_up" />
          <h2 className="text-lg font-semibold text-[#EEEEEE]">
            AI Growth Plan
          </h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={retryPlan}
          disabled={retrying}
          className="inline-flex items-center gap-2"
        >
          {retrying && <Spinner size="xs" />}
          <span>{retrying ? "Generating..." : "Refresh Plan"}</span>
        </Button>
      </div>

      {error && (
        <p className="mt-4 rounded-md bg-red-500/15 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}

      {focusAreas.length === 0 ? (
        <p className="mt-4 text-sm text-[#EEEEEE]/70">
          Not enough specific feedback yet to build a growth plan. Once your
          manager adds detailed monthly reviews, your focus areas will appear
          here.
        </p>
      ) : (
        <div className="mt-5 space-y-4">
          {focusAreas.map((area) => {
            const done = area.status === "done";
            const isBusy = busyId === area.id;
            return (
              <div
                key={area.id}
                className="rounded-lg border border-white/10 bg-[#232931] p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3
                      className={`font-semibold ${
                        done
                          ? "text-[#EEEEEE]/60 line-through"
                          : "text-[#EEEEEE]"
                      }`}
                    >
                      {area.title}
                    </h3>
                    <p className="mt-1 text-sm text-[#EEEEEE]/85">
                      <span className="font-medium text-[#4ECCA3]">
                        Next step:{" "}
                      </span>
                      {area.action}
                    </p>
                  </div>

                  {allowToggle && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => toggleStatus(area)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors disabled:opacity-70 ${
                        done
                          ? "bg-[#4ECCA3] text-[#232931]"
                          : "bg-[#393E46] text-[#EEEEEE] hover:bg-[#4ECCA3]/20"
                      }`}
                    >
                      {isBusy && <Spinner size="xs" />}
                      <span>
                        {isBusy ? "Saving..." : done ? "Done" : "Mark done"}
                      </span>
                    </button>
                  )}
                </div>

                <blockquote className="mt-3 border-l-2 border-[#4ECCA3]/60 pl-3 text-xs italic text-[#EEEEEE]/65">
                  &ldquo;{area.evidence}&rdquo;
                </blockquote>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}