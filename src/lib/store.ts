import { createSeedState, seedAlerts, type ServerRecord, type StoreState } from "./seed";
import { buildSeries, type RangeKey } from "./metrics";
import type {
  Alert,
  App,
  Container,
  Deployment,
  DeploymentDetail,
  LogEntry,
  LogLevel,
  MetricsData,
  OverviewData,
  OverviewStats,
  Server,
} from "./types";

const globalForStore = globalThis as typeof globalThis & {
  __harborStore?: StoreState;
};

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 997;
  return h;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}

function nowIso(): string {
  return new Date().toISOString();
}

function pushLog(
  state: StoreState,
  entry: Omit<LogEntry, "id" | "ts"> & { ts?: string },
) {
  state.logs.unshift({
    id: `log-${state.seq++}`,
    ts: entry.ts ?? nowIso(),
    level: entry.level,
    source: entry.source,
    target: entry.target,
    message: entry.message,
  });
  if (state.logs.length > 400) state.logs.length = 400;
}

const ROUTINE_LOGS: Array<{
  level: LogLevel;
  source: LogEntry["source"];
  target: string;
  message: string;
}> = [
  { level: "info", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "debug", source: "container", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "container", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "warn", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "server", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "info", source: "server", target: "demo-service", message: "Synthetic monitoring event." },
  { level: "debug", source: "app", target: "demo-service", message: "Synthetic monitoring event." },
];

function syncMetrics(state: StoreState) {
  const t = Date.now() / 1000;

  for (const server of state.servers) {
    if (server.status === "offline") {
      server.cpu = 0;
      server.memory = 0;
      server.lastHeartbeatSec += 1;
    } else {
      const phase = hash(server.id);
      server.cpu = round(
        clamp(server.baseCpu + Math.sin(t / 47 + phase) * 6 + (Math.random() - 0.5) * 5, 3, 99),
      );
      server.memory = round(
        clamp(server.baseMemory + Math.sin(t / 71 + phase) * 3 + (Math.random() - 0.5) * 2.5, 8, 97),
      );
      server.disk = round(clamp(server.baseDisk + Math.sin(t / 600) * 0.6, 5, 97));
      server.lastHeartbeatSec = Math.floor(Math.random() * 6) + 2;
      server.uptimeDays = server.uptimeDays;
    }
    server.containers = state.containers.filter((c) => c.serverId === server.id).length;
  }

  for (const container of state.containers) {
    if (container.restartUntil && Date.now() >= container.restartUntil) {
      container.restartUntil = undefined;
      container.status = "running";
      container.cpu = container.cpuBase || 6;
      container.memoryMb = container.memoryBase || 256;
      pushLog(state, {
        level: "info",
        source: "container",
        target: container.name,
        message: "容器重启完成，健康检查通过",
      });
    }
    if (container.status === "running") {
      container.cpu = round(
        clamp(
          container.cpuBase + Math.sin(t / 31 + hash(container.id)) * 2 + (Math.random() - 0.5) * 1.5,
          0.4,
          99,
        ),
      );
    }
  }

  while (Date.now() - state.lastLogTick > 7000 && state.logs.length < 400) {
    const template = ROUTINE_LOGS[Math.floor(Math.random() * ROUTINE_LOGS.length)];
    state.lastLogTick += 7000;
    pushLog(state, {
      ...template,
      ts: new Date(state.lastLogTick).toISOString(),
    });
  }
  if (state.logs.length >= 400) state.lastLogTick = Date.now();
}

const STEP_LOGS: Record<string, (dep: Deployment) => string[]> = {
  拉取代码: (dep) => [
    `git fetch origin --tags  # commit ${dep.commit}`,
    `checkout release/${dep.version.replace(/^v/, "")}`,
  ],
  拉取构建上下文: (dep) => [
    `Cloning repository northwind/${dep.appId}.git (commit ${dep.commit})`,
    `branch: release/${dep.version.replace(/^v/, "")}`,
  ],
  构建镜像: (dep) => [
    `$ docker build -t registry.local/${dep.appId}:${dep.version.replace(/^v/, "")} .`,
    "#8 exporting to image",
    "#8 writing image sha256:4f2a9c0d8e... done  (214MB)",
  ],
  推送镜像: (dep) => [
    `$ docker push registry.local/${dep.appId}:${dep.version.replace(/^v/, "")}`,
    "digest: sha256:4f2a9c0d8e7712ab size: 214MB (pushed)",
  ],
  锁定目标版本: (dep) => [
    `target version resolved: ${dep.version}`,
    `previous version: ${dep.previousVersion}`,
  ],
  拉取历史镜像: (dep) => [
    `$ docker pull registry.local/${dep.appId}:${dep.version.replace(/^v/, "")}`,
    "Status: Downloaded newer image for registry.local",
  ],
  替换容器: (dep) => [
    "stagger 1/2: stopping old container (grace 10s)",
    "stagger 1/2: starting new container",
    "stagger 2/2: traffic shifted via nginx upstream",
  ],
  健康检查: (dep) => [
    "GET /healthz -> 200 OK (3/3)",
    `GET /metrics -> 200 OK`,
    `deployment ${dep.id} finished successfully`,
  ],
};

function advanceDeployments(state: StoreState) {
  const now = Date.now();

  for (const dep of state.deployments) {
    if (dep.status !== "deploying" && dep.status !== "pending") continue;

    const started = Date.parse(dep.startedAt);
    const elapsed = (now - started) / 1000;
    const app = state.apps.find((a) => a.id === dep.appId);
    const steps = dep.steps;
    const n = steps.length;

    dep.status = "deploying";
    const threshold = (i: number) => dep.etaSec * ((i + 1) / n) * 0.92;
    let completed = 0;
    for (let i = 0; i < n; i++) if (elapsed >= threshold(i)) completed++;

    for (let i = 0; i < n; i++) {
      const step = steps[i];
      if (i < completed) {
        if (step.status !== "success") {
          step.status = "success";
          step.startedAt = new Date(started + (i === 0 ? 0 : threshold(i - 1)) * 1000).toISOString();
          step.durationSec = Math.max(1, Math.round(dep.etaSec / n));
          const lines = STEP_LOGS[step.name]?.(dep) ?? [`step ${step.name} completed`];
          for (const message of lines) {
            dep.logs.push({ ts: nowIso(), level: "info", message });
            if (app) {
              pushLog(state, {
                level: "info",
                source: "deploy",
                target: dep.id,
                message: `[${app.name}] ${message}`,
              });
            }
          }
        }
      } else if (i === completed && step.status !== "running" && step.status !== "success") {
        step.status = "running";
        step.startedAt = new Date(
          started + (i === 0 ? 0 : threshold(i - 1)) * 1000,
        ).toISOString();
      }
    }

    if (elapsed < dep.etaSec) continue;

    dep.status = "success";
    dep.finishedAt = new Date(started + dep.etaSec * 1000).toISOString();
    dep.durationSec = Math.round(dep.etaSec);
    for (const step of dep.steps) {
      step.status = "success";
      step.durationSec = step.durationSec ?? Math.max(1, Math.round(dep.etaSec / n));
    }

    if (app) {
      app.version = dep.version;
      app.status = "healthy";
      app.healthyReplicas = app.replicas;
      app.lastDeployedAt = dep.finishedAt;
      app.updatedBy = dep.operator;
      for (const container of state.containers) {
        if (container.appId === app.id) {
          container.image = `${app.image}:${dep.version.replace(/^v/, "")}`;
          container.status = "running";
          container.cpu = container.cpuBase || 6;
          container.memoryMb = container.memoryBase || 256;
          container.restartUntil = undefined;
        }
      }
      dep.logs.push({
        ts: dep.finishedAt,
        level: "info",
        message: `${dep.type === "rollback" ? "回滚" : "部署"}完成：${app.name} 当前版本 ${dep.version}，耗时 ${dep.durationSec}s`,
      });
      pushLog(state, {
        level: "info",
        source: "deploy",
        target: dep.id,
        message: `${app.name} ${dep.version} ${dep.type === "rollback" ? "回滚" : "部署"}成功，健康检查 2/2 通过`,
      });
      pushLog(state, {
        level: "info",
        source: "app",
        target: app.id,
        message: `服务已切换至 ${dep.version}，新容器接管流量`,
      });
    }
  }
}

function sync(state: StoreState) {
  syncMetrics(state);
  advanceDeployments(state);
}

export function getState(): StoreState {
  if (!globalForStore.__harborStore) {
    globalForStore.__harborStore = createSeedState();
  }
  const state = globalForStore.__harborStore;
  sync(state);
  return state;
}

function activeDeployment(state: StoreState, appId: string): Deployment | undefined {
  return state.deployments.find(
    (d) => d.appId === appId && (d.status === "deploying" || d.status === "pending"),
  );
}

export function listServers(): Server[] {
  return getState().servers;
}

export function listContainers(): Container[] {
  return getState().containers;
}

export function listApps(): App[] {
  return getState().apps;
}

export function listDeployments(appId?: string): Deployment[] {
  const state = getState();
  const list = appId
    ? state.deployments.filter((d) => d.appId === appId)
    : state.deployments;
  return [...list].sort((a, b) => (a.startedAt < b.startedAt ? 1 : -1));
}

function computeAlerts(state: StoreState): Alert[] {
  const alerts: Alert[] = [...seedAlerts];
  const degraded = state.apps.filter((a) => a.status === "degraded");
  for (const app of degraded) {
    alerts.push({
      id: `alert-app-${app.id}`,
      level: "warning",
      title: `${app.name} 副本异常`,
      detail: `${app.healthyReplicas}/${app.replicas} 副本健康，请检查容器日志。`,
      time: app.lastDeployedAt,
    });
  }
  return alerts;
}

function computeStats(state: StoreState): OverviewStats {
  const today = new Date().toDateString();
  const todayDeployments = state.deployments.filter(
    (d) => new Date(d.startedAt).toDateString() === today,
  );
  return {
    serversOnline: state.servers.filter((s) => s.status !== "offline").length,
    serversTotal: state.servers.length,
    containersRunning: state.containers.filter((c) => c.status === "running").length,
    containersTotal: state.containers.length,
    appsHealthy: state.apps.filter((a) => a.status === "healthy").length,
    appsTotal: state.apps.length,
    deploymentsToday: todayDeployments.length,
    failedToday: todayDeployments.filter((d) => d.status === "failed").length,
  };
}

export function getOverview(range: RangeKey): OverviewData {
  const state = getState();
  const online = state.servers.filter((s) => s.status !== "offline");
  const avg = (pick: (s: ServerRecord) => number) =>
    online.length ? online.reduce((sum, s) => sum + pick(s), 0) / online.length : 0;
  const cluster = {
    cpu: round(avg((s) => s.cpu)),
    memory: round(avg((s) => s.memory)),
    disk: round(avg((s) => s.disk)),
  };

  return {
    stats: computeStats(state),
    cluster,
    series: buildSeries(range, {
      cpu: cluster.cpu,
      memory: cluster.memory,
      disk: cluster.disk,
    }),
    servers: state.servers,
    alerts: computeAlerts(state).slice(0, 6),
    deployments: listDeployments().slice(0, 6),
  };
}

export function getMetrics(range: RangeKey): MetricsData {
  const state = getState();
  const online = state.servers.filter((s) => s.status !== "offline");
  const avg = (pick: (s: ServerRecord) => number) =>
    online.length ? online.reduce((sum, s) => sum + pick(s), 0) / online.length : 0;
  const cluster = {
    cpu: round(avg((s) => s.cpu)),
    memory: round(avg((s) => s.memory)),
    disk: round(avg((s) => s.disk)),
  };

  const topProcesses = [
    { pid: 21844, name: "node /app/dist/main.js", server: "prod-sh-01", cpu: 18.4, memory: 812 },
    { pid: 9032, name: "python -m uvicorn app:api", server: "prod-sh-02", cpu: 6.2, memory: 388 },
    { pid: 7731, name: "mysqld", server: "prod-sh-01", cpu: 8.9, memory: 1560 },
    { pid: 14780, name: "nginx: worker process", server: "edge-gz-01", cpu: 22.7, memory: 214 },
    { pid: 4821, name: "redis-server *:6379", server: "prod-sh-01", cpu: 1.8, memory: 174 },
    { pid: 6612, name: "next-server (v3.8.2)", server: "prod-sh-01", cpu: 12.4, memory: 486 },
  ].map((p) => ({
    ...p,
    cpu: round(clamp(p.cpu + (Math.random() - 0.5) * 4, 0.2, 99)),
  }));

  return {
    range,
    series: buildSeries(range, cluster),
    perServer: state.servers.map((s) => ({
      serverId: s.id,
      name: s.name,
      status: s.status,
      cpu: s.cpu,
      memory: s.memory,
      disk: s.disk,
    })),
    nodeSeries: state.servers
      .filter((s) => s.status !== "offline")
      .map((s) => ({
        serverId: s.id,
        name: s.name,
        series: buildSeries(range, {
          cpu: s.baseCpu || s.cpu,
          memory: s.baseMemory || s.memory,
          disk: s.baseDisk || s.disk,
        }),
      })),
    topProcesses,
  };
}

export function getLogs(params: {
  target?: string;
  level?: string;
  source?: string;
  limit?: number;
}): LogEntry[] {
  const state = getState();
  let logs = state.logs;
  if (params.target && params.target !== "all") {
    logs = logs.filter((l) => l.target === params.target);
  }
  if (params.level && params.level !== "all") {
    const levels = params.level.split(",");
    logs = logs.filter((l) => levels.includes(l.level));
  }
  if (params.source && params.source !== "all") {
    logs = logs.filter((l) => l.source === params.source);
  }
  return logs.slice(0, params.limit ?? 120);
}

export function getLogTargets(): { target: string; source: string; count: number }[] {
  const state = getState();
  const map = new Map<string, { target: string; source: string; count: number }>();
  for (const log of state.logs) {
    const key = `${log.source}:${log.target}`;
    const existing = map.get(key);
    if (existing) existing.count += 1;
    else map.set(key, { target: log.target, source: log.source, count: 1 });
  }
  return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 18);
}

export function getDeploymentDetail(id: string): DeploymentDetail | null {
  const state = getState();
  const dep = state.deployments.find((d) => d.id === id);
  if (!dep) return null;
  const app = state.apps.find((a) => a.id === dep.appId);
  return {
    ...dep,
    appDomain: app?.domain ?? "",
    appStack: app?.stack ?? "",
  };
}

function nextVersion(version: string): string {
  const match = version.match(/^v?(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return version;
  return `v${match[1]}.${match[2]}.${Number(match[3]) + 1}`;
}

function randomCommit(): string {
  return Math.random().toString(16).slice(2, 9);
}

const DEPLOY_STEPS = ["拉取代码", "构建镜像", "推送镜像", "替换容器", "健康检查"];
const ROLLBACK_STEPS = ["锁定目标版本", "拉取历史镜像", "替换容器", "健康检查"];

function createDeploymentInternal(
  state: StoreState,
  app: App,
  opts: {
    version: string;
    previousVersion: string;
    type: "deploy" | "rollback";
    strategy: "rolling" | "recreate";
    operator: string;
  },
): Deployment {
  const startedAt = nowIso();
  const names = opts.type === "rollback" ? ROLLBACK_STEPS : DEPLOY_STEPS;
  const dep: Deployment = {
    id: `dep-${state.seq++}`,
    appId: app.id,
    appName: app.name,
    version: opts.version,
    previousVersion: opts.previousVersion,
    env: app.env,
    type: opts.type,
    status: "deploying",
    operator: opts.operator,
    strategy: opts.strategy,
    commit: randomCommit(),
    startedAt,
    etaSec: opts.type === "rollback" ? 10 : 14,
    steps: names.map((name) => ({ name, status: "pending" })),
    logs: [
      {
        ts: startedAt,
        level: "info",
        message: `开始${opts.type === "rollback" ? "回滚" : "部署"} ${app.name} ${opts.version}（${opts.strategy === "rolling" ? "滚动" : "重建"}发布）`,
      },
    ],
  };
  state.deployments.unshift(dep);
  app.status = "deploying";
  pushLog(state, {
    level: "info",
    source: "deploy",
    target: dep.id,
    message: `${opts.type === "rollback" ? "回滚" : "部署"}任务已创建：${app.name} ${opts.previousVersion} → ${opts.version}`,
  });
  return dep;
}

export type ActionResult =
  | { ok: true; message: string; deployment?: Deployment }
  | { ok: false; status: number; message: string };

export function deployApp(
  appId: string,
  input: { version?: string; strategy?: "rolling" | "recreate"; operator?: string },
): ActionResult {
  const state = getState();
  const app = state.apps.find((a) => a.id === appId);
  if (!app) return { ok: false, status: 404, message: "应用不存在" };
  if (activeDeployment(state, appId)) {
    return { ok: false, status: 409, message: "该应用存在进行中的部署任务" };
  }
  const version = input.version?.trim() || nextVersion(app.version);
  if (!/^v?\d+\.\d+\.\d+$/.test(version)) {
    return { ok: false, status: 400, message: "版本号格式应为 v1.2.3" };
  }
  if (version === app.version) {
    return { ok: false, status: 400, message: "新版本号不能与当前版本相同" };
  }
  const dep = createDeploymentInternal(state, app, {
    version: version.startsWith("v") ? version : `v${version}`,
    previousVersion: app.version,
    type: "deploy",
    strategy: input.strategy ?? "rolling",
    operator: input.operator ?? "陈默",
  });
  return { ok: true, message: `已创建部署任务 ${dep.id}`, deployment: dep };
}

export function rollbackDeployment(
  deploymentId: string,
  operator = "陈默",
): ActionResult {
  const state = getState();
  const target = state.deployments.find((d) => d.id === deploymentId);
  if (!target) return { ok: false, status: 404, message: "部署记录不存在" };
  const app = state.apps.find((a) => a.id === target.appId);
  if (!app) return { ok: false, status: 404, message: "应用不存在" };
  if (activeDeployment(state, app.id)) {
    return { ok: false, status: 409, message: "该应用存在进行中的部署任务" };
  }
  if (target.previousVersion === app.version) {
    return { ok: false, status: 400, message: "当前已运行该历史版本，无需回滚" };
  }
  const dep = createDeploymentInternal(state, app, {
    version: target.previousVersion,
    previousVersion: app.version,
    type: "rollback",
    strategy: "rolling",
    operator,
  });
  return { ok: true, message: `已创建回滚任务 ${dep.id}`, deployment: dep };
}

export function appAction(
  appId: string,
  action: "start" | "stop" | "restart",
): ActionResult {
  const state = getState();
  const app = state.apps.find((a) => a.id === appId);
  if (!app) return { ok: false, status: 404, message: "应用不存在" };
  if (activeDeployment(state, appId)) {
    return { ok: false, status: 409, message: "应用正在部署中，请稍后再试" };
  }
  const appContainers = state.containers.filter((c) => c.appId === app.id);

  if (action === "start") {
    app.status = "healthy";
    app.healthyReplicas = app.replicas;
    for (const container of appContainers) {
      container.status = "running";
      container.cpu = container.cpuBase || 5;
      container.memoryMb = container.memoryBase || 256;
    }
    pushLog(state, {
      level: "info",
      source: "app",
      target: app.id,
      message: `应用已手动启动，${app.replicas} 个副本恢复运行`,
    });
    return { ok: true, message: `${app.name} 已启动` };
  }

  if (action === "stop") {
    app.status = "stopped";
    app.healthyReplicas = 0;
    for (const container of appContainers) {
      container.status = "exited";
      container.cpu = 0;
      container.memoryMb = 0;
    }
    pushLog(state, {
      level: "warn",
      source: "app",
      target: app.id,
      message: `应用已手动停止，所有副本已退出`,
    });
    return { ok: true, message: `${app.name} 已停止` };
  }

  const dep = createDeploymentInternal(state, app, {
    version: app.version,
    previousVersion: app.version,
    type: "deploy",
    strategy: "rolling",
    operator: "陈默",
  });
  return { ok: true, message: `已触发 ${app.name} 重启`, deployment: dep };
}

export function containerAction(
  containerId: string,
  action: "start" | "stop" | "restart",
): ActionResult {
  const state = getState();
  const container = state.containers.find((c) => c.id === containerId);
  if (!container) return { ok: false, status: 404, message: "容器不存在" };

  const app = container.appId
    ? state.apps.find((a) => a.id === container.appId)
    : undefined;

  if (action === "stop") {
    if (container.status === "exited") {
      return { ok: false, status: 400, message: "容器已处于停止状态" };
    }
    container.status = "exited";
    container.cpu = 0;
    container.memoryMb = 0;
    pushLog(state, {
      level: "warn",
      source: "container",
      target: container.name,
      message: "容器已停止（docker stop）",
    });
    if (app) {
      app.healthyReplicas = Math.max(0, app.healthyReplicas - 1);
      if (app.healthyReplicas === 0 && app.status === "healthy") app.status = "degraded";
    }
    return { ok: true, message: `${container.name} 已停止` };
  }

  if (action === "start") {
    if (container.status === "running") {
      return { ok: false, status: 400, message: "容器已在运行" };
    }
    container.status = "running";
    container.cpu = container.cpuBase || 5;
    container.memoryMb = container.memoryBase || 256;
    pushLog(state, {
      level: "info",
      source: "container",
      target: container.name,
      message: "容器已启动（docker start）",
    });
    if (app) {
      app.healthyReplicas = Math.min(app.replicas, app.healthyReplicas + 1);
      if (app.status === "stopped") app.status = "healthy";
      if (app.healthyReplicas >= app.replicas) app.status = "healthy";
    }
    return { ok: true, message: `${container.name} 已启动` };
  }

  container.status = "restarting";
  container.restartUntil = Date.now() + 4000;
  container.cpu = 0;
  pushLog(state, {
    level: "info",
    source: "container",
    target: container.name,
    message: "容器正在重启（docker restart）",
  });
  return { ok: true, message: `${container.name} 正在重启` };
}
