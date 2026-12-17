"use client";

import { useId } from "react";
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, TextareaHTMLAttributes } from "react";
import type { Score } from "@/server/interfaces";

export const cx = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ");

export function Icon({ name, filled, className }: { name: string; filled?: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={cx("material-symbols-rounded select-none leading-none", className)}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "ghost";
  loading?: boolean;
}

const buttonVariants = {
  primary: "bg-mint text-page hover:brightness-110",
  ghost: "border border-ink/20 text-ink hover:bg-ink/5",
};

export function Button({
  variant = "primary",
  loading = false,
  type = "button",
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold transition",
        "disabled:cursor-not-allowed disabled:opacity-60",
        buttonVariants[variant],
        className,
      )}
      {...props}
    >
      {loading && <Icon name="progress_activity" className="animate-spin motion-reduce:animate-none" />}
      {children}
    </button>
  );
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-2xl border border-ink/10 bg-surface p-6", className)} {...props} />;
}

const fieldStyles =
  "w-full rounded-xl border border-ink/15 bg-surface px-4 py-3 text-ink placeholder:text-ink/40 transition focus:border-mint";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium text-ink/80">{label}</span>
      {children}
    </label>
  );
}

export function Input({ label, className, ...props }: { label: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <Field label={label}>
      <input className={cx(fieldStyles, className)} {...props} />
    </Field>
  );
}

export function Textarea({ label, className, ...props }: { label: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <Field label={label}>
      <textarea className={cx(fieldStyles, "min-h-32 resize-y", className)} {...props} />
    </Field>
  );
}

const SCORES: Score[] = [1, 2, 3, 4, 5];

interface ScorePickerProps {
  label: string;
  value: Score | null;
  onChange: (score: Score) => void;
}

// Native radio inputs give arrow-key navigation and screen-reader support for free.
export function ScorePicker({ label, value, onChange }: ScorePickerProps) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-ink/80">{label}</legend>
      <div className="flex gap-2">
        {SCORES.map((score) => (
          <label key={score} className="flex-1">
            <input
              type="radio"
              name={name}
              value={score}
              checked={value === score}
              onChange={() => onChange(score)}
              className="peer sr-only"
            />
            <span
              className={cx(
                "block cursor-pointer rounded-xl border border-ink/15 py-2.5 text-center font-heading font-semibold transition",
                "hover:border-mint peer-checked:border-mint peer-checked:bg-mint peer-checked:text-page",
                "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-mint",
              )}
            >
              {score}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}