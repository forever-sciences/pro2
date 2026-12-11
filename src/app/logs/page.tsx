"use client";

import {
  ArrowDownToLine,
  Filter,
  Pause,
  Play,
  RefreshCw,
  Search,
  Terminal,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
} from "@/components/ui";
import {
  formatDateTime,
  levelBg,
  levelColor,
  sourceLabel,
} from "@/lib/format";
import type { LogEntry } from "@/lib/types";
import { useApi } from "@/lib/useApi";

interface LogsResponse {
  logs: LogEntry[];
  targets: { target: string; source: string; count: number }[];
}

const LEVELS = ["all", "info", "warn", "error", "debug"] as const;

const sourceTone: Record<string, string> = {
  app: "text-accent",
  container: "text-violet",
  server: "text-ok",
  deploy: "text-warn",
};

function LogsContent() {
  const searchParams = useSearchParams();
  const initialTarget = searchParams.get("target") ?? "all";

  const [target, setTarget] = useState(initialTarget);
  const [level, setLevel] = useState<string>("all");
  const [source, setSource] = useState("all");
  const [query, setQuery] = useState("");
  const [live, setLive] = useState(true);
  const [autoScroll, setAutoScroll] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const url = useMemo(() => {
    const sp = new URLSearchParams();
    if (target !== "all") sp.set("target", target);
    if (level !== "all") sp.set("level", level);
    if (source !== "all") sp.set("source", source);
    sp.set("limit", "200");
    return `/api/logs?${sp.toString()}`;
  }, [target, level, source]);

  const { data, error, reload } = useApi<LogsResponse>(url, live ? 3500 : 0);

  const ordered = useMemo(() => {
    const logs = data?.logs ?? [];
    const filtered = query
      ? logs.filter(
          (log) =>
            log.message.toLowerCase().includes(query.toLowerCase()) ||
            log.target.toLowerCase().includes(query.toLowerCase()),
        )
      : logs;
    return [...filtered].reverse();
  }, [data, query]);

  useEffect(() => {
    if (!autoScroll || !live) return;
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [ordered, autoScroll, live]);

  const targets = data?.targets ?? [];
  const total = targets.reduce((sum, item) => sum + item.count, 0);

  return (
    <div>
      <PageHeader
        title="日志中心"
        description="聚合应用、容器、节点与部署流水线日志，支持来源与级别过滤。"
        actions={
          <>
            <button
              onClick={() => setLive((prev) => !prev)}
              className={`flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[12px] transition-colors ${
                live
                  ? "border-ok/30 bg-ok/[0.08] text-ok"
                  : "border-line bg-surface text-muted hover:text-ink"
              }`}
            >
              {live ? (
                <>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ok opacity-60" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-ok" />
                  </span>
                  实时刷新中
                </>
              ) : (
                <>
                  <Pause size={12} />
                  已暂停
                </>
              )}
            </button>
            <Button variant="ghost" onClick={reload} title="刷新">
              <RefreshCw size={14} />
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[230px_1fr]">
        <Card className="h-fit overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-[13px] font-medium text-ink">日志来源</h2>
            <p className="mt-0.5 text-[10.5px] text-muted">最近 200 条 · 共 {total} 条</p>
          </div>
          <div className="max-h-[560px] overflow-y-auto p-2">
            <button
              onClick={() => setTarget("all")}
              className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-[12px] transition-colors ${
                target === "all"
                  ? "bg-accent/[0.09] text-accent"
                  : "text-muted hover:bg-white/[0.04] hover:text-ink"
              }`}
            >
              <span className="flex items-center gap-2">
                <Terminal size={13} />
                全部来源
              </span>
              <span className="text-[10px] text-muted">{total}</span>
            </button>
            <div className="my-1 h-px bg-line/60" />
            <div className="space-y-0.5">
              {targets.map((item) => (
                <button
                  key={`${item.source}-${item.target}`}
                  onClick={() => setTarget(item.target)}
                  className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[11.5px] transition-colors ${
                    target === item.target
                      ? "bg-accent/[0.09] text-accent"
                      : "text-muted hover:bg-white/[0.04] hover:text-ink"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`mono shrink-0 text-[9.5px] ${
                        target === item.target
                          ? "text-accent/80"
                          : sourceTone[item.source] ?? "text-muted"
                      }`}
                    >
                      {sourceLabel[item.source] ?? item.source}
                    </span>
                    <span className="mono truncate">{item.target}</span>
                  </span>
                  <span className="text-[10px] text-[#5a6e84]">{item.count}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="border-t border-line px-3 py-2.5">
            <p className="text-[10px] leading-relaxed text-[#5a6e84]">
              日志来自内置模拟引擎，包含巡检与业务示例流量。
            </p>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1">
              {LEVELS.map((item) => (
                <button
                  key={item}
                  onClick={() => setLevel(item)}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11.5px] uppercase transition-colors ${
                    level === item
                      ? "bg-white/[0.07] text-ink"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {item === "all" ? (
                    "全部"
                  ) : (
                    <>
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item === "info"
                            ? "bg-accent"
                            : item === "warn"
                              ? "bg-warn"
                              : item === "error"
                                ? "bg-bad"
                                : "bg-muted"
                        }`}
                      />
                      {item}
                    </>
                  )}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5">
                <Filter size={12} className="text-muted" />
                <select
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                  className="bg-transparent text-[11px] text-ink outline-none"
                >
                  <option value="all">全部类型</option>
                  <option value="app">应用</option>
                  <option value="container">容器</option>
                  <option value="server">服务器</option>
                  <option value="deploy">部署</option>
                </select>
              </div>
              <div className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5">
                <Search size={12} className="text-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜索关键字"
                  className="w-32 bg-transparent text-[11.5px] text-ink outline-none placeholder:text-[#536679]"
                />
              </div>
              <button
                onClick={() => setAutoScroll((prev) => !prev)}
                className={`flex h-8 items-center gap-1 rounded-md border px-2.5 text-[11px] transition-colors ${
                  autoScroll
                    ? "border-accent/30 bg-accent/[0.07] text-accent"
                    : "border-line bg-surface text-muted"
                }`}
                title="自动滚动到底部"
              >
                <ArrowDownToLine size={12} />
                跟随
              </button>
            </div>
          </div>

          {target !== "all" ? (
            <div className="flex items-center gap-2 border-b border-line px-4 py-2 text-[11px] text-muted">
              当前来源
              <Badge tone="info">{target}</Badge>
              <button
                onClick={() => setTarget("all")}
                className="text-[10.5px] text-accent hover:underline"
              >
                清除
              </button>
            </div>
          ) : null}

          {error ? (
            <p className="px-4 py-6 text-[12.5px] text-bad">日志加载失败：{error}</p>
          ) : !data ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 10 }).map((_, i) => (
                <Skeleton key={i} className="h-5" />
              ))}
            </div>
          ) : ordered.length === 0 ? (
            <EmptyState
              icon={<Terminal size={18} />}
              title="没有匹配的日志"
              description="尝试切换来源、级别或清空搜索关键字"
            />
          ) : (
            <div
              ref={scrollRef}
              className="h-[calc(100vh-330px)] min-h-[420px] overflow-auto bg-[#05090f]"
            >
              <div className="min-w-[760px]">
                {ordered.map((log) => (
                  <div
                    key={log.id}
                    className="grid grid-cols-[112px_50px_48px_130px_1fr] items-start gap-2 border-b border-white/[0.03] px-3 py-1 font-mono text-[11px] leading-5 hover:bg-white/[0.02]"
                  >
                    <span className="shrink-0 text-[#4c5f74]">
                      {formatDateTime(log.ts)}
                    </span>
                    <span
                      className={`w-fit rounded px-1 text-[9px] uppercase leading-4 ${levelBg[log.level] ?? "bg-white/5 text-muted"}`}
                    >
                      {log.level}
                    </span>
                    <span className={`text-[10px] ${sourceTone[log.source] ?? "text-muted"}`}>
                      {sourceLabel[log.source] ?? log.source}
                    </span>
                    <span className="truncate text-[#7f93a9]" title={log.target}>
                      {log.target}
                    </span>
                    <span
                      className={`min-w-0 break-words ${
                        levelColor[log.level] ?? "text-ink/85"
                      }`}
                    >
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[10.5px] text-muted">
            <span className="flex items-center gap-1.5">
              {live ? (
                <Play size={10} className="text-ok" />
              ) : (
                <Pause size={10} className="text-warn" />
              )}
              {live ? "每 3.5 秒拉取增量日志" : "实时刷新已暂停"}
            </span>
            <span>显示 {ordered.length} 条</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function LogsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px]" />}>
      <LogsContent />
    </Suspense>
  );
}
