"use client";

import {
  Boxes,
  Clock,
  GitBranch,
  Globe,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCw,
  ScrollText,
  Square,
  TriangleAlert,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import Drawer from "@/components/Drawer";
import LogLines from "@/components/LogLines";
import Modal from "@/components/Modal";
import StatusBadge from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import {
  Badge,
  Button,
  Card,
  PageHeader,
  Progress,
  Skeleton,
} from "@/components/ui";
import {
  appStatusMeta,
  envMeta,
  formatRelative,
} from "@/lib/format";
import type { App, Deployment, LogEntry } from "@/lib/types";
import { postJson, useApi } from "@/lib/useApi";

const gradients = [
  "from-[#12394d] to-[#0c1b27] text-accent",
  "from-[#2b2144] to-[#141020] text-violet",
  "from-[#0f3a2e] to-[#0a1d19] text-ok",
  "from-[#3d2c14] to-[#1c150b] text-warn",
  "from-[#3a1f2a] to-[#1d1015] text-bad",
  "from-[#1b2f47] to-[#0e1824] text-[#60a5fa]",
];

function bumpVersion(version: string): string {
  const match = version.match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return version;
  return `v${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function AppLogs({ app }: { app: App }) {
  const { data, error } = useApi<{ logs: LogEntry[] }>(
    `/api/logs?target=${encodeURIComponent(app.id)}&limit=80`,
    4000,
  );
  const lines = useMemo(() => (data ? [...data.logs].reverse() : []), [data]);
  if (error) return <p className="text-[12px] text-bad">{error}</p>;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        <Badge tone="muted">{app.stack}</Badge>
        <Badge tone="muted">{app.env === "production" ? "生产环境" : "预发环境"}</Badge>
        <Badge tone="info">{app.version}</Badge>
      </div>
      <LogLines lines={lines} height={420} empty="该应用暂无日志" />
      <p className="text-[10.5px] text-muted">日志每 4 秒自动刷新，仅展示最近 80 条。</p>
    </div>
  );
}

export default function AppsPage() {
  const toast = useToast();
  const { data, error, reload } = useApi<{ apps: App[] }>("/api/apps", 3000);
  const { data: depData } = useApi<{ deployments: Deployment[] }>(
    "/api/deployments",
    3000,
  );

  const [deployTarget, setDeployTarget] = useState<App | null>(null);
  const [version, setVersion] = useState("");
  const [strategy, setStrategy] = useState<"rolling" | "recreate">("rolling");
  const [submitting, setSubmitting] = useState(false);
  const [stopTarget, setStopTarget] = useState<App | null>(null);
  const [logTarget, setLogTarget] = useState<App | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const apps = data?.apps ?? [];
  const deployments = depData?.deployments ?? [];

  const counts = {
    healthy: apps.filter((a) => a.status === "healthy").length,
    attention: apps.filter((a) => a.status === "degraded" || a.status === "stopped").length,
    deploying: apps.filter((a) => a.status === "deploying").length,
  };

  const activeDeploymentFor = (appId: string) =>
    deployments.find(
      (d) => d.appId === appId && (d.status === "deploying" || d.status === "pending"),
    );

  const openDeploy = (app: App) => {
    setDeployTarget(app);
    setVersion(bumpVersion(app.version));
    setStrategy("rolling");
  };

  const submitDeploy = async () => {
    if (!deployTarget) return;
    setSubmitting(true);
    try {
      const res = await postJson<{ message: string }>(
        `/api/apps/${deployTarget.id}/actions`,
        { action: "deploy", version, strategy },
      );
      toast.push({ title: "部署任务已创建", description: res.message, tone: "success" });
      setDeployTarget(null);
      reload();
    } catch (err) {
      toast.push({
        title: "创建部署失败",
        description: err instanceof Error ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const runAction = async (app: App, action: "start" | "stop" | "restart") => {
    setBusy(`${app.id}:${action}`);
    try {
      const res = await postJson<{ message: string }>(
        `/api/apps/${app.id}/actions`,
        { action },
      );
      toast.push({
        title: res.message,
        tone: action === "stop" ? "warning" : "success",
      });
      setStopTarget(null);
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

  return (
    <div>
      <PageHeader
        title="应用"
        description="从构建到上线：查看副本健康度、触发部署、重启或停止服务。"
        actions={
          <>
            <Button variant="ghost" onClick={reload} title="刷新">
              <RefreshCw size={14} />
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                toast.push({
                  title: "演示环境未连接 Git 仓库",
                  description: "真实场景下会引导选择仓库与分支并生成应用。",
                  tone: "info",
                })
              }
            >
              <Plus size={14} />
              接入应用
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "应用总数", value: apps.length, tone: "text-ink" },
          { label: "运行健康", value: counts.healthy, tone: "text-ok" },
          { label: "需要关注", value: counts.attention, tone: "text-warn" },
          { label: "部署中", value: counts.deploying, tone: "text-accent" },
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
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[300px]" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
          {apps.map((app, index) => {
            const statusMeta = appStatusMeta[app.status];
            const env = envMeta[app.env];
            const active = activeDeploymentFor(app.id);
            const completedSteps =
              active?.steps.filter((step) => step.status === "success").length ?? 0;
            const progress = active
              ? (completedSteps / active.steps.length) * 100
              : 0;
            const currentStep =
              active?.steps.find(
                (step) => step.status === "running" || step.status === "pending",
              )?.name ?? "";
            const isDeploying = app.status === "deploying";

            return (
              <Card key={app.id} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br ${gradients[index % gradients.length]}`}
                    >
                      <Boxes size={18} />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[14px] font-semibold text-ink">{app.name}</h2>
                        <span
                          className={`rounded border px-1.5 py-px text-[10px] font-medium ${env.className}`}
                        >
                          {env.label}
                        </span>
                      </div>
                      <p className="mono mt-0.5 text-[10.5px] text-muted">{app.id}</p>
                    </div>
                  </div>
                  <StatusBadge meta={statusMeta} pulse={isDeploying} />
                </div>

                <p className="mt-3 line-clamp-2 min-h-[34px] text-[12px] leading-relaxed text-muted">
                  {app.description}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[11.5px]">
                  <div className="flex items-center gap-1.5 text-muted">
                    <GitBranch size={12} />
                    当前版本
                    <span className="mono ml-auto text-ink/90">{app.version}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted">
                    <Layers size={12} />
                    副本
                    <span className="ml-auto text-ink/90">
                      <span
                        className={
                          app.healthyReplicas === app.replicas ? "text-ok" : "text-warn"
                        }
                      >
                        {app.healthyReplicas}
                      </span>
                      /{app.replicas}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted">
                    <Globe size={12} />
                    域名
                    <span className="mono ml-auto truncate text-[10.5px] text-ink/80" title={app.domain}>
                      {app.domain}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-muted">
                    <Clock size={11} />
                    最近发布
                    <span className="ml-auto text-[10.5px] text-ink/80">
                      {formatRelative(app.lastDeployedAt)}
                    </span>
                  </div>
                </div>

                {active ? (
                  <div className="mt-3.5 rounded-lg border border-accent/20 bg-accent/[0.06] px-3 py-2.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="flex items-center gap-1.5 text-accent">
                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-accent" />
                        正在 {active.type === "rollback" ? "回滚" : "部署"} {active.version}
                      </span>
                      <span className="mono text-[10px] text-muted">
                        {completedSteps}/{active.steps.length}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Progress value={progress} tone="info" />
                    </div>
                    <p className="mt-1.5 text-[10.5px] text-muted">
                      当前步骤：{currentStep || "等待调度"}
                    </p>
                  </div>
                ) : (
                  <div className="mt-3.5 flex items-center gap-1.5 rounded-lg border border-line bg-raised/40 px-3 py-2 text-[10.5px] text-muted">
                    <Rocket size={11} />
                    {app.updatedBy} 于 {formatRelative(app.lastDeployedAt)}发布 {app.version}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-3.5">
                  <Link
                    href="/deployments"
                    className="flex items-center gap-1 text-[11px] text-muted transition-colors hover:text-accent"
                  >
                    <GitBranch size={11} />
                    部署历史
                  </Link>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      onClick={() => setLogTarget(app)}
                      title="查看日志"
                    >
                      <ScrollText size={12} />
                    </Button>
                    {app.status === "stopped" ? (
                      <Button
                        size="sm"
                        onClick={() => runAction(app, "start")}
                        disabled={busy?.startsWith(app.id)}
                      >
                        <Play size={12} />
                        启动
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => setStopTarget(app)}
                        disabled={isDeploying || busy?.startsWith(app.id)}
                      >
                        <Square size={11} />
                        停止
                      </Button>
                    )}
                    <Button
                      size="sm"
                      onClick={() => runAction(app, "restart")}
                      disabled={isDeploying || busy?.startsWith(app.id)}
                    >
                      <RotateCw size={12} />
                      重启
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => openDeploy(app)}
                      disabled={isDeploying}
                    >
                      <Rocket size={12} />
                      部署
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={deployTarget !== null}
        onClose={() => setDeployTarget(null)}
        title={`部署 ${deployTarget?.name ?? ""}`}
        description="填写目标版本并选择发布策略，任务将进入滚动发布流水线。"
        footer={
          <>
            <Button onClick={() => setDeployTarget(null)}>取消</Button>
            <Button
              variant="primary"
              onClick={submitDeploy}
              disabled={submitting || !version.trim()}
            >
              {submitting ? (
                <RotateCw size={14} className="animate-spin" />
              ) : (
                <Rocket size={14} />
              )}
              开始部署
            </Button>
          </>
        }
      >
        {deployTarget ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-line bg-raised/40 px-3.5 py-3 text-[11.5px]">
              <div>
                <p className="text-[10px] text-muted">应用</p>
                <p className="mt-0.5 text-ink">
                  {deployTarget.name}
                  <span className="mono ml-1.5 text-[10px] text-muted">{deployTarget.id}</span>
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted">环境</p>
                <p className="mt-0.5 text-ink">{envMeta[deployTarget.env].label}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted">当前版本</p>
                <p className="mono mt-0.5 text-ink/90">{deployTarget.version}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted">技术栈</p>
                <p className="mt-0.5 text-ink/90">{deployTarget.stack}</p>
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11.5px] text-muted">
                目标版本号
              </label>
              <input
                value={version}
                onChange={(event) => setVersion(event.target.value)}
                placeholder="例如 v2.4.2"
                className="mono h-9 w-full rounded-lg border border-line bg-[#080d15] px-3 text-[12.5px] text-ink outline-none transition-colors placeholder:text-[#4f6377] focus:border-accent/60"
              />
              <p className="mt-1.5 text-[10.5px] text-muted">
                镜像地址：registry.local/{deployTarget.id}:{version.replace(/^v/, "") || "…"}
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-[11.5px] text-muted">发布策略</label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  {
                    key: "rolling" as const,
                    title: "滚动发布",
                    desc: "逐个替换容器，零停机切换流量",
                  },
                  {
                    key: "recreate" as const,
                    title: "重建发布",
                    desc: "先停止旧容器，再启动新版本",
                  },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStrategy(item.key)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      strategy === item.key
                        ? "border-accent/50 bg-accent/[0.07]"
                        : "border-line bg-raised/40 hover:border-[#2b435b]"
                    }`}
                  >
                    <p className="text-[12px] text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                      {item.desc}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            {deployTarget.env === "production" ? (
              <div className="flex items-start gap-2 rounded-lg border border-warn/25 bg-warn/[0.06] px-3 py-2.5 text-[11px] leading-relaxed text-warn/90">
                <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                生产环境发布将直接影响线上流量，请确认版本号与镜像已通过测试。
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={stopTarget !== null}
        onClose={() => setStopTarget(null)}
        title={`停止 ${stopTarget?.name ?? ""}`}
        description="停止后所有副本容器将退出，域名请求会立即失败。"
        footer={
          <>
            <Button onClick={() => setStopTarget(null)}>取消</Button>
            <Button
              variant="danger"
              onClick={() => stopTarget && runAction(stopTarget, "stop")}
              disabled={busy?.startsWith(stopTarget?.id ?? "")}
            >
              <Square size={13} />
              确认停止
            </Button>
          </>
        }
      >
        <div className="rounded-lg border border-bad/25 bg-bad/[0.06] px-3.5 py-3 text-[11.5px] leading-relaxed text-bad/90">
          此操作会停止 {stopTarget?.name} 的全部 {stopTarget?.replicas} 个副本，可通过「启动」按钮恢复。
        </div>
      </Modal>

      <Drawer
        open={logTarget !== null}
        onClose={() => setLogTarget(null)}
        title={`${logTarget?.name ?? ""} · 运行日志`}
        subtitle={<span className="mono">{logTarget?.id} · {logTarget?.version}</span>}
      >
        {logTarget ? <AppLogs app={logTarget} /> : null}
      </Drawer>
    </div>
  );
}
