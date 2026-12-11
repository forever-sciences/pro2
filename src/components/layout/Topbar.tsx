"use client";

import { Bell, CircleHelp, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const pageTitles: Record<string, { title: string; crumb: string }> = {
  "/": { title: "仪表盘", crumb: "总览" },
  "/monitoring": { title: "监控中心", crumb: "总览" },
  "/logs": { title: "日志中心", crumb: "总览" },
  "/servers": { title: "服务器", crumb: "资源" },
  "/containers": { title: "容器", crumb: "资源" },
  "/apps": { title: "应用", crumb: "交付" },
  "/deployments": { title: "部署记录", crumb: "交付" },
};

const mobileNav = [
  { href: "/", label: "仪表盘" },
  { href: "/monitoring", label: "监控" },
  { href: "/logs", label: "日志" },
  { href: "/servers", label: "服务器" },
  { href: "/containers", label: "容器" },
  { href: "/apps", label: "应用" },
  { href: "/deployments", label: "部署" },
];

export default function Topbar() {
  const pathname = usePathname();
  const meta = pageTitles[pathname] ?? { title: "控制台", crumb: "总览" };
  const [clock, setClock] = useState<string>("");

  useEffect(() => {
    const render = () => {
      const now = new Date();
      setClock(
        now.toLocaleString("zh-CN", {
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }),
      );
    };
    render();
    const timer = setInterval(render, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-[#070b12]/85 backdrop-blur-md">
      <div className="flex h-[56px] items-center justify-between gap-4 px-4 md:px-7">
        <div className="flex items-center gap-3">
          <div className="md:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-accent to-violet text-[10px] font-bold text-[#06121c]">
              HC
            </div>
          </div>
          <div>
            <div className="flex items-center gap-1.5 text-[11px] text-muted">
              <span>{meta.crumb}</span>
              <span className="text-[#3b4c5f]">/</span>
              <span className="text-ink/80">{meta.title}</span>
            </div>
            <p className="text-[13px] font-medium leading-tight text-ink md:text-[14px]">
              {meta.title}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[12px] text-muted lg:flex">
            <Search size={13} />
            <input
              placeholder="搜索应用 / 容器 / 节点…"
              className="w-44 bg-transparent text-[12px] text-ink outline-none placeholder:text-[#586b80]"
            />
            <kbd className="rounded border border-line bg-white/[0.04] px-1 py-px text-[9.5px] text-[#65788e]">
              ⌘K
            </kbd>
          </div>

          <div className="hidden items-center gap-1.5 rounded-full border border-ok/20 bg-ok/[0.07] px-2.5 py-1 text-[11px] text-ok sm:flex">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ok" />
            </span>
            生产集群正常
          </div>

          <span className="mono hidden text-[11px] text-muted xl:block">{clock || "--:--:--"}</span>

          <button className="relative rounded-lg border border-line bg-surface p-1.5 text-muted transition-colors hover:text-ink">
            <Bell size={15} />
            <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-bad" />
          </button>
          <button className="rounded-lg border border-line bg-surface p-1.5 text-muted transition-colors hover:text-ink">
            <CircleHelp size={15} />
          </button>
          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#2b3d52] to-[#16222f] text-[11px] font-medium text-ink">
            陈
          </div>
        </div>
      </div>

      <nav className="flex gap-1 overflow-x-auto border-t border-line/70 px-3 py-2 md:hidden">
        {mobileNav.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] ${
                active ? "bg-accent/15 text-accent" : "text-muted"
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
