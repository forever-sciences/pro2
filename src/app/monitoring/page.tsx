"use client";

import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  RefreshCw,
  Server,
} from "lucide-react";
import { useMemo, useState } from "react";
import EChart from "@/components/EChart";
import StatusBadge from "@/components/StatusBadge";
import {
  Button,
  Card,
  PageHeader,
  Progress,
  Skeleton,
  StatCard,
} from "@/components/ui";
import { nodeLinesOption, serverBarOption } from "@/lib/charts";
import { percent, serverStatusMeta, tierFor } from "@/lib/format";
import type { RangeKey } from "@/lib/metrics";
import type { MetricsData } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "30m", label: "30 分钟" },
  { key: "1h", label: "1 小时" },
  { key: "6h", label: "6 小时" },
  { key: "24h", label: "24 小时" },
];

export default function MonitoringPage() {
  const [range, setRange] = useState<RangeKey>("1h");
  const { data, error, reload } = useApi<MetricsData>(
    `/api/metrics?range=${range}`,
    5000,
  );

  const cpuOption = useMemo(
    () => (data ? nodeLinesOption(data.nodeSeries, "cpu") : null),
    [data],
  );
  const memoryOption = useMemo(
    () => (data ? nodeLinesOption(data.nodeSeries, "memory") : null),
    [data],
  );
  const barOption = useMemo(
    () => (data ? serverBarOption(data.perServer) : null),
    [data],
  );

  const online = data?.perServer.filter((s) => s.status !== "offline") ?? [];
  const avgCpu = data
    ? online.reduce((sum, s) => sum + s.cpu, 0) / Math.max(online.length, 1)
    : 0;
  const avgMemory = data
    ? online.reduce((sum, s) => sum + s.memory, 0) / Math.max(online.length, 1)
    : 0;
  const avgDisk = data
    ? online.reduce((sum, s) => sum + s.disk, 0) / Math.max(online.length, 1)
    : 0;

  return (
    <div>
      <PageHeader
        title="监控中心"
        description="节点级资源曲线与进程占用，便于快速定位性能瓶颈。"
        actions={
          <>
            <div className="flex items-center gap-0.5 rounded-lg border border-line bg-surface p-0.5">
              {RANGES.map((item) => (
                <button
                  key={item.key}
                  onClick={() => setRange(item.key)}
                  className={`rounded-md px-2.5 py-1 text-[11.5px] transition-colors ${
                    range === item.key
                      ? "bg-raised text-ink shadow-sm"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <Button variant="ghost" onClick={reload} title="刷新">
              <RefreshCw size={14} />
            </Button>
          </>
        }
      />

      {error ? (
        <Card className="mb-4 border-bad/30 bg-bad/[0.06] p-4 text-[12.5px] text-bad">
          数据加载失败：{error}
        </Card>
      ) : null}

      {!data ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-[104px]" />
            ))}
          </div>
          <Skeleton className="h-[340px]" />
          <Skeleton className="h-[340px]" />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="集群平均 CPU"
              value={avgCpu.toFixed(1)}
              unit="%"
              icon={<Cpu size={16} />}
              tone={tierFor(avgCpu) === "bad" ? "bad" : "info"}
              hint={`${online.length} 个在线节点参与统计`}
            />
            <StatCard
              label="集群平均内存"
              value={avgMemory.toFixed(1)}
              unit="%"
              icon={<MemoryStick size={16} />}
              tone={tierFor(avgMemory)}
              hint={`峰值节点 ${online.reduce((max, s) => Math.max(max, s.memory), 0).toFixed(0)}%`}
            />
            <StatCard
              label="集群平均磁盘"
              value={avgDisk.toFixed(1)}
              unit="%"
              icon={<HardDrive size={16} />}
              tone={tierFor(avgDisk)}
              hint="含 Docker 镜像层占用"
            />
            <StatCard
              label="在线节点"
              value={online.length}
              unit={`/ ${data.perServer.length}`}
              icon={<Server size={16} />}
              tone="ok"
              hint="心跳间隔 ≤ 15s 视为在线"
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Card className="p-5">
              <div className="mb-1 flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-medium text-ink">CPU 使用率 · 按节点</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    时间范围 {RANGES.find((r) => r.key === range)?.label}
                  </p>
                </div>
                <Activity size={15} className="text-accent/70" />
              </div>
              {cpuOption ? <EChart option={cpuOption} height={280} /> : null}
            </Card>
            <Card className="p-5">
              <div className="mb-1 flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-medium text-ink">内存使用率 · 按节点</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    时间范围 {RANGES.find((r) => r.key === range)?.label}
                  </p>
                </div>
                <MemoryStick size={15} className="text-violet/80" />
              </div>
              {memoryOption ? <EChart option={memoryOption} height={280} /> : null}
            </Card>
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <Card className="p-5 xl:col-span-2">
              <div className="mb-1 flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-medium text-ink">节点资源对比</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    当前瞬时值，离线节点显示为 0
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {data.perServer.map((server) => (
                    <span
                      key={server.serverId}
                      className="hidden items-center gap-1 text-[10.5px] text-muted lg:flex"
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          server.status === "online"
                            ? "bg-ok"
                            : server.status === "warning"
                              ? "bg-warn"
                              : "bg-bad"
                        }`}
                      />
                      {server.name}
                    </span>
                  ))}
                </div>
              </div>
              {barOption ? <EChart option={barOption} height={280} /> : null}
            </Card>

            <Card className="p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-[14px] font-medium text-ink">Top 进程</h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">按 CPU 占用排序</p>
                </div>
              </div>
              <ul className="space-y-3">
                {data.topProcesses.map((proc) => (
                  <li key={`${proc.server}-${proc.pid}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="mono truncate text-[11.5px] text-ink/90">{proc.name}</p>
                        <p className="mono text-[10px] text-[#5a6e84]">
                          pid {proc.pid} · {proc.server}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] tabular-nums text-muted">
                        {proc.cpu.toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Progress value={proc.cpu * 2} tone={tierFor(proc.cpu * 2)} />
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="mb-3 text-[14px] font-medium text-ink">节点明细</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {data.perServer.map((server) => (
                <div
                  key={server.serverId}
                  className="rounded-lg border border-line bg-raised/40 px-3.5 py-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[12.5px] text-ink">{server.name}</span>
                    <StatusBadge meta={serverStatusMeta[server.status]} />
                  </div>
                  <div className="mt-2.5 grid grid-cols-3 gap-2 text-center">
                    {[
                      { label: "CPU", value: server.cpu },
                      { label: "内存", value: server.memory },
                      { label: "磁盘", value: server.disk },
                    ].map((metric) => (
                      <div key={metric.label}>
                        <p className="text-[10px] text-muted">{metric.label}</p>
                        <p className="mt-0.5 text-[13px] font-medium tabular-nums text-ink/90">
                          {server.status === "offline" ? "—" : percent(metric.value)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
