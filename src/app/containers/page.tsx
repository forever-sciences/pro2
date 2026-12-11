"use client";

import {
  CirclePlay,
  Container as ContainerIcon,
  Play,
  RefreshCw,
  RotateCw,
  ScrollText,
  Search,
  Square,
} from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import Drawer from "@/components/Drawer";
import LogLines from "@/components/LogLines";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Progress,
  Skeleton,
} from "@/components/ui";
import {
  containerStatusMeta,
  formatDateTime,
  tierFor,
} from "@/lib/format";
import type { Container, LogEntry, Server } from "@/lib/types";
import { postJson, useApi } from "@/lib/useApi";

type Action = "start" | "stop" | "restart";

function ContainerLogs({ container }: { container: Container }) {
  const { data, error } = useApi<{ logs: LogEntry[] }>(
    `/api/logs?target=${encodeURIComponent(container.id)}&limit=80`,
    4000,
  );
  const lines = useMemo(
    () => (data ? [...data.logs].reverse() : []),
    [data],
  );

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 text-[11.5px]">
        {[
          ["镜像", container.image],
          ["服务器", container.serverId],
          ["端口", container.ports],
          ["内存上限", `${container.memoryLimitMb} MB`],
          ["创建时间", formatDateTime(container.createdAt)],
          ["重启次数", String(container.restartCount)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-raised/50 px-3 py-2">
            <p className="text-[10px] text-muted">{label}</p>
            <p className="mono mt-0.5 truncate text-[11.5px] text-ink/90" title={value}>
              {value}
            </p>
          </div>
        ))}
      </div>
      {error ? (
        <p className="text-[12px] text-bad">{error}</p>
      ) : (
        <LogLines lines={lines} height={400} empty="该容器暂无日志" />
      )}
      <p className="text-[10.5px] text-muted">日志每 4 秒自动刷新，仅展示最近 80 条。</p>
    </div>
  );
}

function ContainersContent() {
  const searchParams = useSearchParams();
  const initialServer = searchParams.get("server") ?? "all";
  const toast = useToast();

  const { data, error, reload } = useApi<{ containers: Container[] }>(
    "/api/containers",
    4000,
  );
  const { data: serverData } = useApi<{ servers: Server[] }>("/api/servers", 15000);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [serverFilter, setServerFilter] = useState<string>(initialServer);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [selected, setSelected] = useState<Container | null>(null);

  const serverMap = useMemo(() => {
    const map = new Map<string, Server>();
    for (const server of serverData?.servers ?? []) map.set(server.id, server);
    return map;
  }, [serverData]);

  const containers = data?.containers ?? [];
  const counts = {
    all: containers.length,
    running: containers.filter((c) => c.status === "running").length,
    exited: containers.filter((c) => c.status === "exited").length,
    restarting: containers.filter((c) => c.status === "restarting").length,
  };

  const filtered = containers.filter((container) => {
    if (statusFilter !== "all" && container.status !== statusFilter) return false;
    if (serverFilter !== "all" && container.serverId !== serverFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      if (
        !container.name.toLowerCase().includes(q) &&
        !container.image.toLowerCase().includes(q) &&
        !(container.appId ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalMemory = containers
    .filter((c) => c.status === "running")
    .reduce((sum, c) => sum + c.memoryMb, 0);

  const runAction = async (container: Container, action: Action) => {
    setBusy(`${container.id}:${action}`);
    try {
      const res = await postJson<{ message: string }>(
        `/api/containers/${container.id}/actions`,
        { action },
      );
      toast.push({
        title: res.message,
        tone: action === "stop" ? "warning" : "success",
      });
      reload();
    } catch (err) {
      toast.push({
        title: "操作失败",
        description: err instanceof Error ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  const tabs = [
    { key: "all", label: "全部", count: counts.all },
    { key: "running", label: "运行中", count: counts.running },
    { key: "exited", label: "已停止", count: counts.exited },
    { key: "restarting", label: "重启中", count: counts.restarting },
  ];

  return (
    <div>
      <PageHeader
        title="容器"
        description="查看 Docker 容器状态，执行启动、停止与重启操作。"
        actions={
          <Button variant="ghost" onClick={reload} title="刷新">
            <RefreshCw size={14} />
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "运行中", value: counts.running, tone: "text-ok" },
          { label: "已停止", value: counts.exited, tone: "text-muted" },
          { label: "重启中", value: counts.restarting, tone: "text-warn" },
          {
            label: "内存占用",
            value: `${(totalMemory / 1024).toFixed(1)} GB`,
            tone: "text-ink",
          },
        ].map((item) => (
          <Card key={item.label} className="px-4 py-3">
            <p className="text-[11px] text-muted">{item.label}</p>
            <p className={`mt-1 text-[16px] font-semibold ${item.tone}`}>{item.value}</p>
          </Card>
        ))}
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex items-center gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] transition-colors ${
                  statusFilter === tab.key
                    ? "bg-white/[0.06] text-ink"
                    : "text-muted hover:text-ink"
                }`}
              >
                {tab.label}
                <span className="rounded-full bg-white/[0.06] px-1.5 text-[10px] text-muted">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={serverFilter}
              onChange={(event) => setServerFilter(event.target.value)}
              className="h-8 rounded-md border border-line bg-surface px-2 text-[11.5px] text-ink outline-none focus:border-accent/50"
            >
              <option value="all">全部节点</option>
              {(serverData?.servers ?? []).map((server) => (
                <option key={server.id} value={server.id}>
                  {server.name}
                </option>
              ))}
            </select>
            <div className="flex h-8 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5">
              <Search size={12} className="text-muted" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="搜索容器 / 镜像"
                className="w-36 bg-transparent text-[11.5px] text-ink outline-none placeholder:text-[#536679]"
              />
            </div>
          </div>
        </div>

        {error ? (
          <p className="px-4 py-6 text-[12.5px] text-bad">数据加载失败：{error}</p>
        ) : !data ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ContainerIcon size={18} />}
            title="没有匹配的容器"
            description="调整筛选条件或搜索关键字"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-line/70 text-[11px] text-[#64788f]">
                  <th className="px-4 py-2.5 font-medium">容器</th>
                  <th className="px-3 py-2.5 font-medium">镜像</th>
                  <th className="px-3 py-2.5 font-medium">应用</th>
                  <th className="px-3 py-2.5 font-medium">节点</th>
                  <th className="px-3 py-2.5 font-medium">状态</th>
                  <th className="px-3 py-2.5 font-medium">CPU</th>
                  <th className="px-3 py-2.5 font-medium">内存</th>
                  <th className="px-3 py-2.5 font-medium">端口</th>
                  <th className="px-4 py-2.5 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((container) => {
                  const meta = containerStatusMeta[container.status];
                  const memoryPct =
                    container.memoryLimitMb > 0
                      ? (container.memoryMb / container.memoryLimitMb) * 100
                      : 0;
                  const busyHere = busy?.startsWith(container.id);
                  return (
                    <tr
                      key={container.id}
                      className="border-b border-line/40 text-[12px] last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-line bg-raised text-accent">
                            <CirclePlay size={13} />
                          </div>
                          <div>
                            <p className="mono text-[12px] text-ink">{container.name}</p>
                            <p className="mono text-[10px] text-[#5a6e84]">{container.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="mono max-w-[200px] truncate px-3 py-2.5 text-[11px] text-muted" title={container.image}>
                        {container.image}
                      </td>
                      <td className="px-3 py-2.5">
                        {container.appId ? (
                          <Badge tone="info">{container.appId}</Badge>
                        ) : (
                          <span className="text-[11px] text-[#5a6e84]">基础设施</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-[11.5px] text-muted">
                        {serverMap.get(container.serverId)?.name ?? container.serverId}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          meta={meta}
                          pulse={container.status === "restarting"}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="text-[11px] tabular-nums text-ink/80">
                          {container.status === "running"
                            ? `${container.cpu.toFixed(1)}%`
                            : "—"}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="w-24">
                          <div className="mb-1 flex justify-between text-[10px] text-muted">
                            <span>{container.memoryMb} MB</span>
                            <span>{memoryPct.toFixed(0)}%</span>
                          </div>
                          <Progress value={memoryPct} tone={tierFor(memoryPct)} />
                        </div>
                      </td>
                      <td className="mono px-3 py-2.5 text-[10.5px] text-[#6b7f95]">
                        {container.ports}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelected(container)}
                            className="rounded-md p-1.5 text-muted transition-colors hover:bg-white/5 hover:text-ink"
                            title="查看日志"
                          >
                            <ScrollText size={13} />
                          </button>
                          {container.status === "running" ? (
                            <button
                              onClick={() => runAction(container, "stop")}
                              disabled={busyHere}
                              className="rounded-md p-1.5 text-muted transition-colors hover:bg-bad/10 hover:text-bad disabled:opacity-40"
                              title="停止"
                            >
                              <Square size={13} />
                            </button>
                          ) : (
                            <button
                              onClick={() => runAction(container, "start")}
                              disabled={busyHere || container.status === "restarting"}
                              className="rounded-md p-1.5 text-muted transition-colors hover:bg-ok/10 hover:text-ok disabled:opacity-40"
                              title="启动"
                            >
                              <Play size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => runAction(container, "restart")}
                            disabled={busyHere || container.status === "restarting"}
                            className={`rounded-md p-1.5 text-muted transition-colors hover:bg-accent/10 hover:text-accent disabled:opacity-40 ${
                              busyHere ? "animate-spin text-accent" : ""
                            }`}
                            title="重启"
                          >
                            <RotateCw size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Drawer
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.name ?? ""}
        subtitle={
          selected ? <span className="mono">{selected.image}</span> : null
        }
      >
        {selected ? <ContainerLogs container={selected} /> : null}
      </Drawer>
    </div>
  );
}

export default function ContainersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px]" />}>
      <ContainersContent />
    </Suspense>
  );
}
