"use client";

import {
  Activity,
  Boxes,
  ChevronRight,
  Container,
  LayoutDashboard,
  Rocket,
  ScrollText,
  Server,
  ShieldCheck,
  Waypoints,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navGroups = [
  {
    title: "总览",
    items: [
      { href: "/", label: "仪表盘", icon: LayoutDashboard },
      { href: "/monitoring", label: "监控中心", icon: Activity },
      { href: "/logs", label: "日志中心", icon: ScrollText },
    ],
  },
  {
    title: "资源",
    items: [
      { href: "/servers", label: "服务器", icon: Server },
      { href: "/containers", label: "容器", icon: Container },
    ],
  },
  {
    title: "交付",
    items: [
      { href: "/apps", label: "应用", icon: Boxes },
      { href: "/deployments", label: "部署记录", icon: Rocket },
    ],
  },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 z-40 hidden h-screen w-[236px] flex-col border-r border-line bg-[#080d15]/95 md:flex">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-5">
        <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-accent to-violet text-[#06121c] shadow-[0_6px_20px_rgba(56,189,248,0.28)]">
          <Waypoints size={19} strokeWidth={2.4} />
        </div>
        <div>
          <p className="text-[14px] font-semibold leading-tight tracking-tight text-ink">
            Harbor Console
          </p>
          <p className="text-[10.5px] tracking-wide text-muted">轻量级部署平台</p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {navGroups.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2 text-[10px] font-medium uppercase tracking-[0.16em] text-[#5b6e84]">
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`group relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                      active
                        ? "bg-accent/[0.08] text-ink"
                        : "text-muted hover:bg-white/[0.04] hover:text-ink"
                    }`}
                  >
                    {active ? (
                      <span className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-accent" />
                    ) : null}
                    <Icon
                      size={16}
                      className={active ? "text-accent" : "text-[#6d8095] group-hover:text-muted"}
                    />
                    <span className="flex-1">{item.label}</span>
                    {active ? (
                      <ChevronRight size={13} className="text-accent/70" />
                    ) : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-3 mb-3 rounded-lg border border-line bg-raised/60 p-3">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-ok" />
          </span>
          <span className="text-[11.5px] text-ink">模拟引擎运行中</span>
        </div>
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
          节点指标与 Docker 操作由内置模拟器生成，不会执行真实命令。
        </p>
        <div className="mt-2.5 flex items-center gap-1 text-[10.5px] text-[#5f7288]">
          <ShieldCheck size={12} className="text-ok/70" />
          安全沙箱模式
        </div>
      </div>

      <div className="flex items-center gap-2.5 border-t border-line px-4 py-3.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#2b3d52] to-[#16222f] text-[12px] font-medium text-ink">
          陈
        </div>
        <div className="min-w-0">
          <p className="truncate text-[12.5px] text-ink">陈默</p>
          <p className="truncate text-[10.5px] text-muted">平台管理员</p>
        </div>
      </div>
    </aside>
  );
}
