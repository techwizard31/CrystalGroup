"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Button, Icon, Input } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Could not sign in. Try again.");
        return;
      }
      router.push(data.role === "manager" ? "/manager" : "/employee");
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-6 py-12">
      <div className="mb-6 flex size-12 items-center justify-center rounded-2xl bg-mint text-page">
        <Icon name="diamond" filled className="text-3xl" />
      </div>

      <h1 className="text-3xl font-bold">Monthly check-in</h1>
      <p className="mt-2 text-ink/70">Sign in to review your team or see your own feedback.</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        <Input label="Username" name="username" autoComplete="username" autoCapitalize="none" autoFocus required />
        <Input label="Password" name="password" type="password" autoComplete="current-password" required />

        {error && (
          <p role="alert" className="flex items-start gap-2 text-sm text-ink">
            <Icon name="error" className="text-lg text-mint" />
            {error}
          </p>
        )}

        <Button type="submit" loading={loading} className="w-full">
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink/60">
        Demo accounts: <span className="text-ink">manager</span>, or an employee&apos;s first name such as{" "}
        <span className="text-ink">aarav</span>.
      </p>
    </main>
  );
}