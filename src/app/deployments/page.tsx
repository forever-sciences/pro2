"use client";

import {
  ArrowRightLeft,
  CheckCircle2,
  Circle,
  Clock,
  GitCommitHorizontal,
  History,
  Loader2,
  RefreshCw,
  Rocket,
  RotateCcw,
  Terminal,
  User,
  XCircle,
} from "lucide-react";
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
  EmptyState,
  LinkButton,
  PageHeader,
  Progress,
  Skeleton,
} from "@/components/ui";
import {
  deploymentStatusMeta,
  envMeta,
  formatDateTime,
  formatDuration,
  formatRelative,
} from "@/lib/format";
import type { App, Deployment, DeploymentDetail } from "@/lib/types";
import { postJson, useApi } from "@/lib/useApi";

function stepIcon(status: string) {
  if (status === "success")
    return <CheckCircle2 size={15} className="text-ok" />;
  if (status === "running")
    return <Loader2 size={15} className="animate-spin text-accent" />;
  if (status === "failed") return <XCircle size={15} className="text-bad" />;
  return <Circle size={15} className="text-[#3d4f63]" />;
}

function DeploymentDetailPanel({
  id,
  onRollback,
  rollbackDisabled,
}: {
  id: string;
  onRollback: (deployment: Deployment) => void;
  rollbackDisabled: boolean;
}) {
  const { data, error } = useApi<{ deployment: DeploymentDetail }>(
    `/api/deployments/${id}`,
    2000,
  );

  if (error) return <p className="text-[12px] text-bad">{error}</p>;
  if (!data) return <Skeleton className="h-[420px]" />;

  const dep = data.deployment;
  const meta = deploymentStatusMeta[dep.status];
  const completed = dep.steps.filter((step) => step.status === "success").length;
  const progress = (completed / dep.steps.length) * 100;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge meta={meta} pulse={dep.status === "deploying"} />
        <Badge tone={dep.type === "rollback" ? "warn" : "info"}>
          {dep.type === "rollback" ? "回滚发布" : "常规发布"}
        </Badge>
        <Badge tone="muted">{envMeta[dep.env].label}</Badge>
        <Badge tone="muted">{dep.strategy === "rolling" ? "滚动发布" : "重建发布"}</Badge>
      </div>

      <div className="grid grid-cols-2 gap-3 text-[11.5px]">
        {[
          ["应用", `${dep.appName} (${dep.appId})`],
          ["版本变更", `${dep.previousVersion} → ${dep.version}`],
          ["提交", dep.commit],
          ["操作人", dep.operator],
          ["开始时间", formatDateTime(dep.startedAt)],
          ["总耗时", formatDuration(dep.durationSec)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border border-line bg-raised/40 px-3 py-2">
            <p className="text-[10px] text-muted">{label}</p>
            <p className="mono mt-0.5 truncate text-[11.5px] text-ink/90" title={value}>
              {value}
            </p>
          </div>
        ))}
      </div>

      {dep.status === "deploying" || dep.status === "pending" ? (
        <div className="rounded-lg border border-accent/20 bg-accent/[0.06] px-3.5 py-3">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="text-accent">流水线执行中</span>
            <span className="mono text-[10.5px] text-muted">
              {completed}/{dep.steps.length} 步
            </span>
          </div>
          <div className="mt-2">
            <Progress value={progress} tone="info" />
          </div>
        </div>
      ) : null}

      <div>
        <h4 className="mb-3 flex items-center gap-1.5 text-[12px] font-medium text-ink">
          <History size={13} className="text-muted" />
          发布流水线
        </h4>
        <ol className="relative ml-1.5 space-y-3.5 border-l border-line pl-5">
          {dep.steps.map((step) => (
            <li key={step.name} className="relative">
              <span className="absolute -left-[27.5px] top-0 rounded-full bg-surface p-0.5">
                {stepIcon(step.status)}
              </span>
              <div className="flex items-center justify-between gap-3">
                <p
                  className={`text-[12px] ${
                    step.status === "running"
                      ? "text-accent"
                      : step.status === "pending"
                        ? "text-muted"
                        : "text-ink"
                  }`}
                >
                  {step.name}
                </p>
                <span className="mono text-[10px] text-muted">
                  {step.durationSec ? `${step.durationSec}s` : ""}
                </span>
              </div>
              <p className="mono mt-0.5 text-[10px] text-[#5a6e84]">
                {step.startedAt ? formatDateTime(step.startedAt) : "等待执行"}
              </p>
            </li>
          ))}
        </ol>
      </div>

      <div>
        <h4 className="mb-2 flex items-center gap-1.5 text-[12px] font-medium text-ink">
          <Terminal size={13} className="text-muted" />
          执行日志
        </h4>
        <LogLines lines={dep.logs} height={280} empty="暂无执行日志" />
      </div>

      {dep.status === "success" || dep.status === "failed" ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-line bg-raised/40 px-3.5 py-3">
          <div>
            <p className="text-[11.5px] text-ink">回滚到上一版本 {dep.previousVersion}</p>
            <p className="mt-0.5 text-[10.5px] text-muted">
              将创建新的回滚任务，并重新执行健康检查。
            </p>
          </div>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onRollback(dep)}
            disabled={rollbackDisabled}
          >
            <RotateCcw size={12} />
            回滚
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export default function DeploymentsPage() {
  const toast = useToast();
  const { data, error, reload } = useApi<{ deployments: Deployment[] }>(
    "/api/deployments",
    3000,
  );
  const { data: appData } = useApi<{ apps: App[] }>("/api/apps", 5000);

  const [statusFilter, setStatusFilter] = useState("all");
  const [appFilter, setAppFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [rollbackTarget, setRollbackTarget] = useState<Deployment | null>(null);
  const [rollingBack, setRollingBack] = useState(false);

  const deployments = data?.deployments ?? [];
  const apps = appData?.apps ?? [];

  const appMap = useMemo(() => {
    const map = new Map<string, App>();
    for (const app of apps) map.set(app.id, app);
    return map;
  }, [apps]);

  const appOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const dep of deployments) map.set(dep.appId, dep.appName);
    return [...map.entries()];
  }, [deployments]);

  const counts = {
    all: deployments.length,
    success: deployments.filter((d) => d.status === "success").length,
    failed: deployments.filter((d) => d.status === "failed").length,
    deploying: deployments.filter(
      (d) => d.status === "deploying" || d.status === "pending",
    ).length,
    rolled_back: deployments.filter((d) => d.status === "rolled_back").length,
  };

  const filtered = deployments.filter((dep) => {
    if (statusFilter !== "all") {
      if (statusFilter === "deploying") {
        if (dep.status !== "deploying" && dep.status !== "pending") return false;
      } else if (dep.status !== statusFilter) {
        return false;
      }
    }
    if (appFilter !== "all" && dep.appId !== appFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      if (
        !dep.id.toLowerCase().includes(q) &&
        !dep.appName.toLowerCase().includes(q) &&
        !dep.version.toLowerCase().includes(q) &&
        !dep.commit.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const confirmRollback = async () => {
    if (!rollbackTarget) return;
    setRollingBack(true);
    try {
      const res = await postJson<{ message: string }>(
        `/api/deployments/${rollbackTarget.id}/rollback`,
      );
      toast.push({ title: "回滚任务已创建", description: res.message, tone: "success" });
      setRollbackTarget(null);
      reload();
    } catch (err) {
      toast.push({
        title: "回滚失败",
        description: err instanceof Error ? err.message : undefined,
        tone: "error",
      });
    } finally {
      setRollingBack(false);
    }
  };

  const rollbackDisabledFor = (dep: Deployment) => {
    const app = appMap.get(dep.appId);
    return app?.status === "deploying" || app?.version === dep.previousVersion;
  };

  const tabs = [
    { key: "all", label: "全部", count: counts.all },
    { key: "success", label: "成功", count: counts.success },
    { key: "failed", label: "失败", count: counts.failed },
    { key: "deploying", label: "进行中", count: counts.deploying },
    { key: "rolled_back", label: "已回滚", count: counts.rolled_back },
  ];

  return (
    <div>
      <PageHeader
        title="部署记录"
        description="追踪每一次发布流水线，支持查看执行日志与一键回滚。"
        actions={
          <>
            <Button variant="ghost" onClick={reload} title="刷新">
              <RefreshCw size={14} />
            </Button>
            <LinkButton href="/apps" variant="primary">
              <Rocket size={14} />
              发起部署
            </LinkButton>
          </>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex flex-wrap items-center gap-1">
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
              value={appFilter}
              onChange={(event) => setAppFilter(event.target.value)}
              className="h-8 rounded-md border border-line bg-surface px-2 text-[11.5px] text-ink outline-none focus:border-accent/50"
            >
              <option value="all">全部应用</option>
              {appOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索任务 / 版本 / 提交"
              className="h-8 w-48 rounded-md border border-line bg-surface px-2.5 text-[11.5px] text-ink outline-none placeholder:text-[#536679] focus:border-accent/50"
            />
          </div>
        </div>

        {error ? (
          <p className="px-4 py-6 text-[12.5px] text-bad">数据加载失败：{error}</p>
        ) : !data ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-12" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<History size={18} />}
            title="没有匹配的部署记录"
            description="调整筛选条件，或前往应用页面发起部署"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1020px] text-left">
              <thead>
                <tr className="border-b border-line/70 text-[11px] text-[#64788f]">
                  <th className="px-4 py-2.5 font-medium">任务</th>
                  <th className="px-3 py-2.5 font-medium">应用</th>
                  <th className="px-3 py-2.5 font-medium">版本变更</th>
                  <th className="px-3 py-2.5 font-medium">类型</th>
                  <th className="px-3 py-2.5 font-medium">状态</th>
                  <th className="px-3 py-2.5 font-medium">提交</th>
                  <th className="px-3 py-2.5 font-medium">操作人</th>
                  <th className="px-3 py-2.5 font-medium">开始时间</th>
                  <th className="px-3 py-2.5 font-medium">耗时</th>
                  <th className="px-4 py-2.5 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((dep) => {
                  const meta = deploymentStatusMeta[dep.status];
                  const disabled = rollbackDisabledFor(dep);
                  return (
                    <tr
                      key={dep.id}
                      onClick={() => setDetailId(dep.id)}
                      className="cursor-pointer border-b border-line/40 text-[12px] last:border-0 hover:bg-white/[0.02]"
                    >
                      <td className="px-4 py-2.5">
                        <span className="mono text-[11.5px] text-ink">{dep.id}</span>
                        <p className="text-[10px] text-[#5a6e84]">
                          {dep.type === "rollback" ? "回滚任务" : "发布任务"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-ink">
                        {dep.appName}
                        <span className="ml-1.5 text-[10px] text-[#5a6e84]">
                          {envMeta[dep.env].label}
                        </span>
                      </td>
                      <td className="mono px-3 py-2.5 text-[11px] text-muted">
                        <span className="text-[#5a6e84]">{dep.previousVersion}</span>
                        <ArrowRightLeft size={10} className="mx-1 inline text-[#41566b]" />
                        <span className="text-ink/85">{dep.version}</span>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone={dep.type === "rollback" ? "warn" : "info"}>
                          {dep.type === "rollback" ? "回滚" : "部署"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusBadge
                          meta={meta}
                          pulse={dep.status === "deploying"}
                        />
                      </td>
                      <td className="mono px-3 py-2.5 text-[11px] text-muted">
                        <span className="flex items-center gap-1">
                          <GitCommitHorizontal size={11} />
                          {dep.commit}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="flex items-center gap-1 text-[11.5px] text-muted">
                          <User size={11} />
                          {dep.operator}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-muted">
                        <span className="flex items-center gap-1">
                          <Clock size={11} />
                          {formatRelative(dep.startedAt)}
                        </span>
                      </td>
                      <td className="mono px-3 py-2.5 text-[11px] text-muted">
                        {formatDuration(dep.durationSec)}
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              setDetailId(dep.id);
                            }}
                            className="rounded-md px-2 py-1 text-[11px] text-accent transition-colors hover:bg-accent/10"
                          >
                            详情
                          </button>
                          <button
                            onClick={(event) => {
                              event.stopPropagation();
                              setRollbackTarget(dep);
                            }}
                            disabled={
                              disabled ||
                              !["success", "failed"].includes(dep.status)
                            }
                            title={
                              disabled
                                ? "应用正在部署或已处于该历史版本"
                                : "回滚到上一版本"
                            }
                            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] text-muted transition-colors hover:bg-bad/10 hover:text-bad disabled:cursor-not-allowed disabled:opacity-35"
                          >
                            <RotateCcw size={11} />
                            回滚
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
        open={detailId !== null}
        onClose={() => setDetailId(null)}
        title={`部署详情 · ${detailId ?? ""}`}
        subtitle="流水线步骤与执行日志每 2 秒自动刷新"
      >
        {detailId ? (
          <DeploymentDetailPanel
            id={detailId}
            onRollback={(dep) => setRollbackTarget(dep)}
            rollbackDisabled={rollbackDisabledFor(
              deployments.find((d) => d.id === detailId) ?? deployments[0],
            )}
          />
        ) : null}
      </Drawer>

      <Modal
        open={rollbackTarget !== null}
        onClose={() => setRollbackTarget(null)}
        title={`回滚 ${rollbackTarget?.appName ?? ""}`}
        description="将基于历史版本创建新的部署任务，并重新执行健康检查。"
        footer={
          <>
            <Button onClick={() => setRollbackTarget(null)}>取消</Button>
            <Button variant="danger" onClick={confirmRollback} disabled={rollingBack}>
              {rollingBack ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <RotateCcw size={13} />
              )}
              确认回滚
            </Button>
          </>
        }
      >
        {rollbackTarget ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-3 rounded-lg border border-line bg-raised/40 px-4 py-4">
              <div className="text-center">
                <p className="text-[10px] text-muted">当前运行</p>
                <p className="mono mt-0.5 text-[15px] text-muted">
                  {appMap.get(rollbackTarget.appId)?.version ?? rollbackTarget.version}
                </p>
              </div>
              <ArrowRightLeft size={15} className="mt-3 text-[#41566b]" />
              <div className="text-center">
                <p className="text-[10px] text-muted">回滚目标</p>
                <p className="mono mt-0.5 text-[15px] font-medium text-ink">
                  {rollbackTarget.previousVersion}
                </p>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-muted">
              回滚任务引用部署 {rollbackTarget.id} 的上一版本，不影响当前正在运行的容器，直到健康检查通过后完成流量切换。
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
