import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-line bg-surface/90 ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  eyebrow?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-[11px] font-medium uppercase tracking-[0.18em] text-accent/80">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-[22px] font-semibold tracking-tight text-ink">{title}</h1>
        {description ? (
          <p className="mt-1 text-[13px] text-muted">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-[#04121b] hover:bg-[#5cc9f5] shadow-[0_4px_18px_rgba(56,189,248,0.2)] font-semibold",
  secondary:
    "border border-line bg-raised text-ink hover:border-[#2b435b] hover:bg-[#16212d]",
  ghost: "text-muted hover:bg-white/5 hover:text-ink",
  danger: "border border-bad/30 bg-bad/10 text-bad hover:bg-bad/20",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-7 gap-1.5 rounded-md px-2.5 text-[12px]",
  md: "h-9 gap-2 rounded-lg px-3.5 text-[13px]",
};

export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "secondary",
  size = "md",
  className = "",
  children,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex items-center justify-center whitespace-nowrap transition-colors ${buttonVariants[variant]} ${buttonSizes[size]} ${className}`}
    >
      {children}
    </Link>
  );
}

export type Tone = "ok" | "warn" | "bad" | "info" | "muted";

const badgeTones: Record<Tone, string> = {
  ok: "border-ok/25 bg-ok/10 text-ok",
  warn: "border-warn/25 bg-warn/10 text-warn",
  bad: "border-bad/25 bg-bad/10 text-bad",
  info: "border-accent/25 bg-accent/10 text-accent",
  muted: "border-white/10 bg-white/5 text-muted",
};

const dotTones: Record<Tone, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-accent",
  muted: "bg-muted",
};

export function Badge({
  tone = "muted",
  dot = false,
  children,
  className = "",
}: {
  tone?: Tone;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${badgeTones[tone]} ${className}`}
    >
      {dot ? <span className={`h-1.5 w-1.5 rounded-full ${dotTones[tone]}`} /> : null}
      {children}
    </span>
  );
}

const progressTones: Record<Tone, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-accent",
  muted: "bg-[#51637a]",
};

export function Progress({
  value,
  tone = "info",
  className = "",
  showLabel = false,
}: {
  value: number;
  tone?: Tone;
  className?: string;
  showLabel?: boolean;
}) {
  const width = Math.min(100, Math.max(0, value));
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${progressTones[tone]}`}
          style={{ width: `${width}%` }}
        />
      </div>
      {showLabel ? (
        <span className="w-11 text-right text-[11px] tabular-nums text-muted">
          {width.toFixed(1)}%
        </span>
      ) : null}
    </div>
  );
}

export function IconBox({
  children,
  tone = "info",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <div
      className={`flex h-9 w-9 items-center justify-center rounded-lg border ${badgeTones[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  icon,
  trend,
  tone = "info",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  icon: ReactNode;
  trend?: "up" | "down" | "flat";
  tone?: Tone;
}) {
  const trendTone =
    trend === "up" ? "text-ok" : trend === "down" ? "text-bad" : "text-muted";
  return (
    <div className="group relative overflow-hidden rounded-xl border border-line bg-surface/90 p-4 transition-colors hover:border-[#29405a]">
      <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-accent/[0.05] blur-2xl transition-opacity group-hover:bg-accent/10" />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[12px] text-muted">{label}</p>
          <p className="mt-1.5 text-[26px] font-semibold leading-none tracking-tight text-ink">
            {value}
            {unit ? (
              <span className="ml-1 text-[13px] font-normal text-muted">{unit}</span>
            ) : null}
          </p>
        </div>
        <IconBox tone={tone}>{icon}</IconBox>
      </div>
      {hint ? (
        <p className={`mt-3 flex items-center gap-1 text-[11px] ${trendTone}`}>{hint}</p>
      ) : null}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton rounded ${className}`} />;
}

export function EmptyState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-14 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-line bg-raised text-muted">
        {icon}
      </div>
      <div>
        <p className="text-[13px] font-medium text-ink">{title}</p>
        {description ? <p className="mt-1 text-[12px] text-muted">{description}</p> : null}
      </div>
    </div>
  );
}
