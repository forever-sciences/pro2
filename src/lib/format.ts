export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.floor(diff / 60_000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.floor(hour / 24);
  if (day < 30) return `${day} 天前`;
  return new Date(iso).toLocaleDateString("zh-CN");
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("zh-CN", { hour12: false });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatDuration(seconds?: number): string {
  if (seconds === undefined) return "—";
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function formatUptime(days: number): string {
  if (days <= 0) return "—";
  if (days === 1) return "1 天";
  return `${days} 天`;
}

export function percent(value: number): string {
  return `${value.toFixed(1)}%`;
}

export function tierFor(value: number): "ok" | "warn" | "bad" {
  if (value >= 85) return "bad";
  if (value >= 70) return "warn";
  return "ok";
}

export const toneText: Record<string, string> = {
  ok: "text-ok",
  warn: "text-warn",
  bad: "text-bad",
  info: "text-accent",
  muted: "text-muted",
};

export const toneBg: Record<string, string> = {
  ok: "bg-ok",
  warn: "bg-warn",
  bad: "bg-bad",
  info: "bg-accent",
  muted: "bg-muted",
};

export interface StatusMeta {
  label: string;
  tone: "ok" | "warn" | "bad" | "info" | "muted";
  dot: string;
}

export const serverStatusMeta: Record<string, StatusMeta> = {
  online: { label: "在线", tone: "ok", dot: "bg-ok" },
  warning: { label: "告警", tone: "warn", dot: "bg-warn" },
  offline: { label: "离线", tone: "bad", dot: "bg-bad" },
};

export const containerStatusMeta: Record<string, StatusMeta> = {
  running: { label: "运行中", tone: "ok", dot: "bg-ok" },
  exited: { label: "已停止", tone: "muted", dot: "bg-muted" },
  restarting: { label: "重启中", tone: "warn", dot: "bg-warn" },
  paused: { label: "已暂停", tone: "warn", dot: "bg-warn" },
};

export const appStatusMeta: Record<string, StatusMeta> = {
  healthy: { label: "健康", tone: "ok", dot: "bg-ok" },
  degraded: { label: "降级", tone: "warn", dot: "bg-warn" },
  stopped: { label: "已停止", tone: "muted", dot: "bg-muted" },
  deploying: { label: "部署中", tone: "info", dot: "bg-accent" },
};

export const deploymentStatusMeta: Record<string, StatusMeta> = {
  pending: { label: "等待中", tone: "warn", dot: "bg-warn" },
  deploying: { label: "部署中", tone: "info", dot: "bg-accent" },
  success: { label: "成功", tone: "ok", dot: "bg-ok" },
  failed: { label: "失败", tone: "bad", dot: "bg-bad" },
  rolled_back: { label: "已回滚", tone: "warn", dot: "bg-warn" },
};

export const envMeta: Record<string, { label: string; className: string }> = {
  production: { label: "生产", className: "border-bad/30 bg-bad/10 text-bad" },
  staging: { label: "预发", className: "border-warn/30 bg-warn/10 text-warn" },
  development: { label: "开发", className: "border-accent/30 bg-accent/10 text-accent" },
};

export const levelColor: Record<string, string> = {
  debug: "text-muted",
  info: "text-accent",
  warn: "text-warn",
  error: "text-bad",
};

export const levelBg: Record<string, string> = {
  debug: "bg-muted/15 text-muted",
  info: "bg-accent/10 text-accent",
  warn: "bg-warn/10 text-warn",
  error: "bg-bad/10 text-bad",
};

export const sourceLabel: Record<string, string> = {
  app: "应用",
  container: "容器",
  server: "服务器",
  deploy: "部署",
};
