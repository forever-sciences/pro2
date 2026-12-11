"use client";

import {
  Activity,
  Cpu,
  HardDrive,
  MemoryStick,
  Plus,
  RefreshCw,
  ScrollText,
  Server as ServerIcon,
  Wifi,
} from "lucide-react";
import Link from "next/link";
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
} from "@/components/ui";
import {
  formatUptime,
  percent,
  serverStatusMeta,
  tierFor,
} from "@/lib/format";
import type { Server } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useToast } from "@/components/Toast";

export default function ServersPage() {
  const { data, error, reload } = useApi<{ servers: Server[] }>("/api/servers", 5000);
  const toast = useToast();

  const servers = data?.servers ?? [];
  const online = servers.filter((s) => s.status === "online").length;
  const warning = servers.filter((s) => s.status === "warning").length;
  const offline = servers.filter((s) => s.status === "offline").length;
  const totalCores = servers
    .filter((s) => s.status !== "offline")
    .reduce((sum, s) => sum + s.cpuCores, 0);
  const totalMemory = servers
    .filter((s) => s.status !== "offline")
    .reduce((sum, s) => sum + s.memoryGb, 0);

  return (
    <div>
      <PageHeader
        title="服务器"
        description="管理纳管节点的连接状态、资源水位与运行角色。"
        actions={
          <>
            <Button variant="ghost" onClick={reload} title="刷新">
              <RefreshCw size={14} />
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                toast.push({
                  title: "演示环境未开启节点接入",
                  description: "接入真实节点需要部署 Agent 并配置 SSH 白名单。",
                  tone: "info",
                })
              }
            >
              <Plus size={14} />
              添加节点
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "在线", value: online, tone: "text-ok" },
          { label: "告警", value: warning, tone: "text-warn" },
          { label: "离线", value: offline, tone: "text-bad" },
          {
            label: "可用算力",
            value: `${totalCores} 核 / ${totalMemory} GB`,
            tone: "text-ink",
          },
        ].map((item) => (
          <Card key={item.label} className="px-4 py-3">
            <p className="text-[11px] text-muted">{item.label}</p>
            <p className={`mt-1 text-[16px] font-semibold ${item.tone}`}>{item.value}</p>
          </Card>
        ))}
      </div>

      {error ? (
        <Card className="mb-4 border-bad/30 bg-bad/[0.06] p-4 text-[12.5px] text-bad">
          数据加载失败：{error}
        </Card>
      ) : null}

      {!data ? (
        <div className="grid gap-4 xl:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[280px]" />
          ))}
        </div>
      ) : servers.length === 0 ? (
        <Card>
          <EmptyState
            icon={<ServerIcon size={18} />}
            title="还没有纳管节点"
            description="通过 Agent 接入你的第一台服务器"
          />
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {servers.map((server) => {
            const meta = serverStatusMeta[server.status];
            const isOffline = server.status === "offline";
            return (
              <Card key={server.id} className="panel-hover p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
                        isOffline
                          ? "border-bad/20 bg-bad/[0.07] text-bad"
                          : "border-line bg-raised text-accent"
                      }`}
                    >
                      <ServerIcon size={18} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-[14px] font-semibold text-ink">{server.name}</h2>
                        <Badge tone="muted" className="mono">
                          {server.role}
                        </Badge>
                      </div>
                      <p className="mono mt-0.5 text-[11px] text-muted">
                        {server.host} · {server.ip}
                      </p>
                    </div>
                  </div>
                  <StatusBadge meta={meta} pulse={server.status === "online"} />
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                  <span>{server.region}</span>
                  <span className="text-[#3b4c5f]">·</span>
                  <span>{server.os}</span>
                  <span className="text-[#3b4c5f]">·</span>
                  <span className="flex items-center gap-1">
                    <Wifi size={11} />
                    {isOffline ? "心跳中断" : `${server.lastHeartbeatSec}s 前心跳`}
                  </span>
                </div>

                <div className="mt-4 space-y-2.5">
                  {[
                    { icon: Cpu, label: "CPU", value: server.cpu },
                    { icon: MemoryStick, label: "内存", value: server.memory },
                    { icon: HardDrive, label: "磁盘", value: server.disk },
                  ].map((metric) => {
                    const Icon = metric.icon;
                    return (
                      <div key={metric.label} className="flex items-center gap-3">
                        <span className="flex w-12 items-center gap-1.5 text-[11px] text-muted">
                          <Icon size={12} />
                          {metric.label}
                        </span>
                        <Progress
                          value={metric.value}
                          tone={tierFor(metric.value)}
                          className="flex-1"
                        />
                        <span className="w-11 text-right text-[11px] tabular-nums text-ink/80">
                          {isOffline ? "—" : percent(metric.value)}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="muted">{server.containers} 个容器</Badge>
                    <Badge tone="muted">{server.cpuCores}C / {server.memoryGb}G</Badge>
                    <Badge tone="muted">运行 {formatUptime(server.uptimeDays)}</Badge>
                    {server.tags.map((tag) => (
                      <span
                        key={tag}
                        className="mono rounded border border-white/[0.06] px-1.5 py-px text-[10px] text-[#5d7189]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <LinkButton href={`/containers?server=${server.id}`} size="sm">
                      <Activity size={12} />
                      容器
                    </LinkButton>
                    <Link
                      href={`/logs?target=${server.name}`}
                      className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11px] text-muted transition-colors hover:bg-white/5 hover:text-ink"
                    >
                      <ScrollText size={12} />
                      节点日志
                    </Link>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
