"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Button,
  Card,
  Icon,
  Input,
  ScorePicker,
  Spinner,
  Textarea,
} from "@/components/ui";
import type { Review, Score } from "@/server/interfaces";

export interface TeamMemberRow {
  id: string;
  name: string;
  username: string;
  reviewedThisMonth: boolean;
  latestReview: Review | null;
}

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth", { method: "DELETE" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      onClick={handleLogout}
      disabled={loading}
      className="inline-flex items-center gap-2"
    >
      {loading ? <Spinner size="xs" /> : <Icon name="logout" />}
      <span>{loading ? "Signing out..." : "Sign out"}</span>
    </Button>
  );
}

export function TeamList({
  members,
  currentMonthLabel,
}: {
  members: TeamMemberRow[];
  currentMonthLabel: string;
}) {
  const [search, setSearch] = useState("");
  const reviewedCount = members.filter((m) => m.reviewedThisMonth).length;

  const filtered = members.filter(
    (m) =>
      m.name.toLowerCase().includes(search.toLowerCase()) ||
      m.username.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-[#EEEEEE]/70">Team Size</p>
          <p className="mt-1 text-2xl font-semibold text-[#EEEEEE]">
            {members.length}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-[#EEEEEE]/70">
            Reviewed ({currentMonthLabel})
          </p>
          <p className="mt-1 text-2xl font-semibold text-[#4ECCA3]">
            {reviewedCount} / {members.length}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-[#EEEEEE]/70">Pending</p>
          <p className="mt-1 text-2xl font-semibold text-[#EEEEEE]">
            {members.length - reviewedCount}
          </p>
        </Card>
      </div>

      <div className="max-w-sm">
        <Input
          label="Search employee"
          placeholder="Search by name or username..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((member) => (
          <Link
            key={member.id}
            href={`/manager/${member.id}`}
            className="block transition-transform hover:-translate-y-0.5"
          >
            <Card className="flex h-full flex-col justify-between gap-4 p-5 border border-white/5 hover:border-[#4ECCA3]/50">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-[#EEEEEE]">
                    {member.name}
                  </h3>
                  <p className="text-xs text-[#EEEEEE]/60">
                    @{member.username}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    member.reviewedThisMonth
                      ? "bg-[#4ECCA3]/15 text-[#4ECCA3]"
                      : "bg-white/10 text-[#EEEEEE]/70"
                  }`}
                >
                  {member.reviewedThisMonth ? "Reviewed" : "Pending"}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-[#EEEEEE]/70">
                {member.latestReview ? (
                  <span>
                    Last avg:{" "}
                    <strong className="text-[#4ECCA3]">
                      {(
                        (member.latestReview.outputQuality +
                          member.latestReview.attendance +
                          member.latestReview.teamwork) /
                        3
                      ).toFixed(1)}
                      /5
                    </strong>
                  </span>
                ) : (
                  <span>No reviews yet</span>
                )}
                <span className="inline-flex items-center gap-1 text-[#4ECCA3]">
                  Review <Icon name="arrow_forward" />
                </span>
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ReviewForm({
  employeeId,
  employeeName,
  defaultMonth,
}: {
  employeeId: string;
  employeeName: string;
  defaultMonth: string; // YYYY-MM-01
}) {
  const router = useRouter();
  const [reviewMonth, setReviewMonth] = useState(defaultMonth.slice(0, 7));
  const [outputQuality, setOutputQuality] = useState<Score>(3);
  const [attendance, setAttendance] = useState<Score>(3);
  const [teamwork, setTeamwork] = useState<Score>(3);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [planStatus, setPlanStatus] = useState<
    "ready" | "insufficient" | "failed" | null
  >(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setPlanStatus(null);
    setLoading(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          reviewMonth: `${reviewMonth}-01`,
          outputQuality,
          attendance,
          teamwork,
          comment: comment.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Failed to submit review.");
        return;
      }

      setPlanStatus(data?.plan?.status ?? "ready");
      setComment("");
      router.refresh();
    } catch {
      setError("Network error while submitting review.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRetryGrowth() {
    setError(null);
    setRetrying(true);
    try {
      const res = await fetch("/api/growth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? "Retry failed.");
        return;
      }
      setPlanStatus(data?.plan?.status ?? "ready");
      router.refresh();
    } finally {
      setRetrying(false);
    }
  }

  return (
    <Card className="p-6">
      <h2 className="text-lg font-semibold text-[#EEEEEE]">
        Submit Monthly Review for {employeeName}
      </h2>
      <p className="mt-1 text-sm text-[#EEEEEE]/70">
        Scores are 1–5. Be specific in your comment—the AI Growth Coach quotes
        your exact words.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="max-w-xs">
          <Input
            type="month"
            label="Review Month"
            value={reviewMonth}
            onChange={(e) => setReviewMonth(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <ScorePicker
            label="Output Quality"
            value={outputQuality}
            onChange={setOutputQuality}
          />
          <ScorePicker
            label="Attendance"
            value={attendance}
            onChange={setAttendance}
          />
          <ScorePicker
            label="Teamwork"
            value={teamwork}
            onChange={setTeamwork}
          />
        </div>

        <Textarea
          label="Written Feedback"
          placeholder="Give concrete examples from this month..."
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          rows={4}
          required
        />

        {error && (
          <p className="rounded-md bg-red-500/15 px-3 py-2 text-sm text-red-300">
            {error}
          </p>
        )}

        {planStatus === "ready" && (
          <p className="rounded-md bg-[#4ECCA3]/15 px-3 py-2 text-sm text-[#4ECCA3]">
            Review saved and AI Growth Plan updated.
          </p>
        )}
        {planStatus === "insufficient" && (
          <p className="rounded-md bg-amber-500/15 px-3 py-2 text-sm text-amber-300">
            Review saved. Not enough specific feedback yet to generate a growth
            plan.
          </p>
        )}
        {planStatus === "failed" && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-amber-500/15 px-3 py-2 text-sm text-amber-300">
            <span>Review saved, but AI Growth Plan failed to generate.</span>
            <Button
              type="button"
              variant="ghost"
              onClick={handleRetryGrowth}
              disabled={retrying}
              className="inline-flex items-center gap-2"
            >
              {retrying && <Spinner size="xs" />}
              <span>{retrying ? "Retrying..." : "Retry AI Plan"}</span>
            </Button>
          </div>
        )}

        <Button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2"
        >
          {loading && <Spinner size="xs" />}
          <span>{loading ? "Saving & analyzing..." : "Submit Review"}</span>
        </Button>
      </form>
    </Card>
  );
}