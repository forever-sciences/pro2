"use client";

import {
  ArrowUpRight,
  Boxes,
  Container,
  Cpu,
  Info,
  MemoryStick,
  RefreshCw,
  Rocket,
  Server,
  TriangleAlert,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import EChart from "@/components/EChart";
import Ring from "@/components/Ring";
import StatusBadge from "@/components/StatusBadge";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LinkButton,
  PageHeader,
  Progress,
  Skeleton,
  StatCard,
} from "@/components/ui";
import { resourceTrendOption } from "@/lib/charts";
import {
  deploymentStatusMeta,
  formatRelative,
  percent,
  serverStatusMeta,
  tierFor,
} from "@/lib/format";
import type { RangeKey } from "@/lib/metrics";
import type { OverviewData } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const RANGES: { key: RangeKey; label: string }[] = [
  { key: "30m", label: "30 分钟" },
  { key: "1h", label: "1 小时" },
  { key: "6h", label: "6 小时" },
  { key: "24h", label: "24 小时" },
];

const alertIcons = {
  critical: <WifiOff size={14} className="text-bad" />,
  warning: <TriangleAlert size={14} className="text-warn" />,
  info: <Info size={14} className="text-accent" />,
};

export default function DashboardPage() {
  const [range, setRange] = useState<RangeKey>("1h");
  const { data, error, reload } = useApi<OverviewData>(
    `/api/overview?range=${range}`,
    5000,
  );

  const trendOption = useMemo(
    () => (data ? resourceTrendOption(data.series) : null),
    [data],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Production Cluster"
        title="集群概览"
        description="实时掌握节点资源、容器状态与发布流水线。数据每 5 秒自动刷新。"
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
            <Button variant="ghost" size="md" onClick={reload} title="立即刷新">
              <RefreshCw size={14} />
            </Button>
            <LinkButton href="/apps" variant="primary">
              <Rocket size={14} />
              新建部署
            </LinkButton>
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
          <div className="grid gap-4 xl:grid-cols-3">
            <Skeleton className="h-[420px] xl:col-span-2" />
            <Skeleton className="h-[420px]" />
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="在线节点"
              value={`${data.stats.serversOnline}/${data.stats.serversTotal}`}
              icon={<Server size={16} />}
              tone="ok"
              hint={
                <>
                  <ArrowUpRight size={12} />
                  {data.stats.serversTotal - data.stats.serversOnline} 个节点离线待处理
                </>
              }
            />
            <StatCard
              label="运行中容器"
              value={data.stats.containersRunning}
              unit={`/ ${data.stats.containersTotal}`}
              icon={<Container size={16} />}
              tone="info"
              hint={
                <>
                  <Container size={12} />
                  {data.stats.containersTotal - data.stats.containersRunning} 个容器已停止
                </>
              }
            />
            <StatCard
              label="健康应用"
              value={data.stats.appsHealthy}
              unit={`/ ${data.stats.appsTotal}`}
              icon={<Boxes size={16} />}
              tone="info"
              hint={
                <>
                  <Boxes size={12} />
                  {data.stats.appsTotal - data.stats.appsHealthy} 个应用需关注
                </>
              }
            />
            <StatCard
              label="今日部署"
              value={data.stats.deploymentsToday}
              unit="次"
              icon={<Rocket size={16} />}
              tone={data.stats.failedToday > 0 ? "warn" : "ok"}
              hint={
                data.stats.failedToday > 0 ? (
                  <>
                    <TriangleAlert size={12} />
                    {data.stats.failedToday} 次失败，待复盘
                  </>
                ) : (
                  <>
                    <Rocket size={12} />
                    全部部署成功
                  </>
                )
              }
            />
          </div>

          <div className="grid gap-4 xl:grid-cols-3">
            <div className="space-y-4 xl:col-span-2">
              <Card className="p-5">
                <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-medium text-ink">资源使用趋势</h2>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      集群平均 CPU / 内存 / 磁盘使用率
                    </p>
                  </div>
                  <div className="flex items-center gap-4 text-[11px] text-muted">
                    <span className="flex items-center gap-1.5">
                      <Cpu size={12} className="text-accent" />
                      CPU {percent(data.cluster.cpu)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MemoryStick size={12} className="text-violet" />
                      内存 {percent(data.cluster.memory)}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Server size={12} className="text-ok" />
                      磁盘 {percent(data.cluster.disk)}
                    </span>
                  </div>
                </div>
                {trendOption ? <EChart option={trendOption} height={276} /> : null}
              </Card>

              <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                  <div>
                    <h2 className="text-[14px] font-medium text-ink">最近部署</h2>
                    <p className="mt-0.5 text-[11.5px] text-muted">
                      发布动态与执行结果
                    </p>
                  </div>
                  <Link
                    href="/deployments"
                    className="flex items-center gap-1 text-[11.5px] text-accent hover:text-[#6ed3fa]"
                  >
                    查看全部 <ArrowUpRight size={12} />
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left">
                    <thead>
                      <tr className="border-b border-line/60 text-[11px] text-[#64788f]">
                        <th className="px-5 py-2 font-medium">应用</th>
                        <th className="px-3 py-2 font-medium">版本</th>
                        <th className="px-3 py-2 font-medium">状态</th>
                        <th className="px-3 py-2 font-medium">操作人</th>
                        <th className="px-5 py-2 text-right font-medium">时间</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.deployments.map((dep) => {
                        const meta = deploymentStatusMeta[dep.status];
                        return (
                          <tr
                            key={dep.id}
                            className="border-b border-line/40 text-[12.5px] last:border-0 hover:bg-white/[0.02]"
                          >
                            <td className="px-5 py-2.5">
                              <span className="text-ink">{dep.appName}</span>
                              <span className="mono ml-2 text-[10.5px] text-[#5a6e84]">
                                {dep.id}
                              </span>
                            </td>
                            <td className="mono px-3 py-2.5 text-[11.5px] text-muted">
                              {dep.version}
                            </td>
                            <td className="px-3 py-2.5">
                              <StatusBadge meta={meta} pulse={dep.status === "deploying"} />
                            </td>
                            <td className="px-3 py-2.5 text-muted">{dep.operator}</td>
                            <td className="px-5 py-2.5 text-right text-[11.5px] text-muted">
                              {formatRelative(dep.startedAt)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>

            <div className="space-y-4">
              <Card className="p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-[14px] font-medium text-ink">集群资源</h2>
                  <Badge tone="muted">近 5 秒</Badge>
                </div>
                <div className="flex items-start justify-around px-1 pt-1">
                  <Ring
                    value={data.cluster.cpu}
                    label="CPU"
                    color="#38bdf8"
                  />
                  <Ring
                    value={data.cluster.memory}
                    label="内存"
                    color="#a78bfa"
                  />
                  <Ring
                    value={data.cluster.disk}
                    label="磁盘"
                    color="#34d399"
                  />
                </div>
                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <div>
                    <p className="text-[10.5px] text-muted">内存总量</p>
                    <p className="mt-0.5 text-[14px] font-medium text-ink">
                      {data.servers
                        .filter((s) => s.status !== "offline")
                        .reduce((sum, s) => sum + s.memoryGb, 0)}{" "}
                      <span className="text-[11px] font-normal text-muted">GB</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[10.5px] text-muted">磁盘总量</p>
                    <p className="mt-0.5 text-[14px] font-medium text-ink">
                      {(
                        data.servers
                          .filter((s) => s.status !== "offline")
                          .reduce((sum, s) => sum + s.diskGb, 0) / 1024
                      ).toFixed(1)}{" "}
                      <span className="text-[11px] font-normal text-muted">TB</span>
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[14px] font-medium text-ink">活跃告警</h2>
                  <Badge tone="warn">{data.alerts.length}</Badge>
                </div>
                {data.alerts.length === 0 ? (
                  <EmptyState
                    icon={<Info size={18} />}
                    title="暂无告警"
                    description="所有节点运行正常"
                  />
                ) : (
                  <ul className="space-y-1">
                    {data.alerts.slice(0, 4).map((alert) => (
                      <li
                        key={alert.id}
                        className="flex gap-2.5 rounded-lg px-1.5 py-2 transition-colors hover:bg-white/[0.03]"
                      >
                        <span className="mt-0.5 shrink-0 rounded-md bg-white/[0.04] p-1.5">
                          {alertIcons[alert.level]}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[12.5px] text-ink">{alert.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
                            {alert.detail}
                          </p>
                          <p className="mt-0.5 text-[10px] text-[#5a6e84]">
                            {formatRelative(alert.time)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-[14px] font-medium text-ink">节点状态</h2>
                  <Link
                    href="/servers"
                    className="flex items-center gap-1 text-[11.5px] text-accent hover:text-[#6ed3fa]"
                  >
                    全部节点 <ArrowUpRight size={12} />
                  </Link>
                </div>
                <ul className="space-y-2.5">
                  {data.servers.map((server) => {
                    const meta = serverStatusMeta[server.status];
                    return (
                      <li key={server.id}>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="flex items-center gap-2 text-ink">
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
                            <span className="text-[10px] text-[#596d84]">
                              {server.region}
                            </span>
                          </span>
                          <span className="text-[10.5px] text-muted">{meta.label}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2">
                          <Progress
                            value={server.cpu}
                            tone={tierFor(server.cpu)}
                            className="w-full"
                          />
                          <span className="w-10 text-right text-[10px] tabular-nums text-[#5d7189]">
                            {server.cpu.toFixed(0)}%
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Card>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
