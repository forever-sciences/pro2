import type {
  Alert,
  App,
  Container,
  Deployment,
  DeployStep,
  LogEntry,
  LogLevel,
  LogSource,
  Server,
} from "./types";

export interface ServerRecord extends Server {
  baseCpu: number;
  baseMemory: number;
  baseDisk: number;
}

export interface ContainerRecord extends Container {
  cpuBase: number;
  memoryBase: number;
  restartUntil?: number;
}

export interface StoreState {
  servers: ServerRecord[];
  containers: ContainerRecord[];
  apps: App[];
  deployments: Deployment[];
  logs: LogEntry[];
  seq: number;
  lastLogTick: number;
}

const MIN = 60_000;
const seedNow = Date.now();

function ago(minutes: number): string {
  return new Date(seedNow - minutes * MIN).toISOString();
}

const servers: ServerRecord[] = [
  {
    id: "demo-id-1",
    name: "Demo resource 1",
    host: "192.0.2.1",
    ip: "192.0.2.2",
    region: "上海 · 张江",
    role: "生产节点",
    os: "Ubuntu 24.04 LTS",
    status: "online",
    cpu: 38.4,
    memory: 64.2,
    disk: 47.8,
    cpuCores: 32,
    memoryGb: 128,
    diskGb: 2048,
    uptimeDays: 46,
    containers: 6,
    tags: ["production", "cn-east-1", "ssd"],
    lastHeartbeatSec: 3,
    baseCpu: 38,
    baseMemory: 64,
    baseDisk: 47.8,
  },
  {
    id: "demo-id-2",
    name: "Demo resource 2",
    host: "192.0.2.3",
    ip: "192.0.2.4",
    region: "上海 · 张江",
    role: "生产节点",
    os: "Ubuntu 24.04 LTS",
    status: "online",
    cpu: 52.1,
    memory: 71.6,
    disk: 62.3,
    cpuCores: 16,
    memoryGb: 64,
    diskGb: 1024,
    uptimeDays: 46,
    containers: 4,
    tags: ["production", "cn-east-1"],
    lastHeartbeatSec: 5,
    baseCpu: 52,
    baseMemory: 71,
    baseDisk: 62.3,
  },
  {
    id: "demo-id-3",
    name: "Demo resource 3",
    host: "192.0.2.5",
    ip: "192.0.2.6",
    region: "北京 · 亦庄",
    role: "生产节点",
    os: "Debian 12",
    status: "offline",
    cpu: 0,
    memory: 0,
    disk: 58.4,
    cpuCores: 16,
    memoryGb: 64,
    diskGb: 1024,
    uptimeDays: 0,
    containers: 0,
    tags: ["production", "cn-north-1"],
    lastHeartbeatSec: 742,
    baseCpu: 0,
    baseMemory: 0,
    baseDisk: 58.4,
  },
  {
    id: "demo-id-4",
    name: "Demo resource 4",
    host: "192.0.2.7",
    ip: "192.0.2.8",
    region: "广州 · 天河",
    role: "边缘节点",
    os: "Alpine 3.20",
    status: "warning",
    cpu: 76.3,
    memory: 88.1,
    disk: 81.2,
    cpuCores: 8,
    memoryGb: 32,
    diskGb: 512,
    uptimeDays: 12,
    containers: 2,
    tags: ["edge", "cn-south-1"],
    lastHeartbeatSec: 12,
    baseCpu: 76,
    baseMemory: 88,
    baseDisk: 81.2,
  },
  {
    id: "demo-id-5",
    name: "Demo resource 5",
    host: "192.0.2.9",
    ip: "192.0.2.10",
    region: "杭州 · 滨江",
    role: "预发节点",
    os: "Ubuntu 22.04 LTS",
    status: "online",
    cpu: 21.5,
    memory: 34.7,
    disk: 28.1,
    cpuCores: 8,
    memoryGb: 32,
    diskGb: 512,
    uptimeDays: 88,
    containers: 3,
    tags: ["staging", "cn-east-2"],
    lastHeartbeatSec: 8,
    baseCpu: 21,
    baseMemory: 34,
    baseDisk: 28.1,
  },
];

const containers: ContainerRecord[] = [
  {
    id: "demo-id-6",
    name: "Demo resource 6",
    image: "nginx:alpine",
    serverId: "demo-id-1",
    appId: "demo-id-7",
    status: "running",
    cpu: 12.4,
    memoryMb: 486,
    memoryLimitMb: 1024,
    ports: "0.0.0.0:3000 → 3000/tcp",
    createdAt: ago(1450),
    restartCount: 0,
    cpuBase: 12.4,
    memoryBase: 486,
  },
  {
    id: "demo-id-8",
    name: "Demo resource 7",
    image: "nginx:alpine",
    serverId: "demo-id-2",
    appId: "demo-id-7",
    status: "running",
    cpu: 9.8,
    memoryMb: 421,
    memoryLimitMb: 1024,
    ports: "0.0.0.0:3001 → 3000/tcp",
    createdAt: ago(1450),
    restartCount: 1,
    cpuBase: 9.8,
    memoryBase: 421,
  },
  {
    id: "demo-id-9",
    name: "Demo resource 8",
    image: "nginx:alpine",
    serverId: "demo-id-1",
    appId: "demo-id-10",
    status: "running",
    cpu: 28.6,
    memoryMb: 812,
    memoryLimitMb: 2048,
    ports: "0.0.0.0:8080 → 8080/tcp",
    createdAt: ago(25),
    restartCount: 0,
    cpuBase: 28.6,
    memoryBase: 812,
  },
  {
    id: "demo-id-11",
    name: "Demo resource 9",
    image: "nginx:alpine",
    serverId: "demo-id-2",
    appId: "demo-id-12",
    status: "running",
    cpu: 6.2,
    memoryMb: 388,
    memoryLimitMb: 1024,
    ports: "0.0.0.0:8090 → 8090/tcp",
    createdAt: ago(1620),
    restartCount: 0,
    cpuBase: 6.2,
    memoryBase: 388,
  },
  {
    id: "demo-id-13",
    name: "Demo resource 10",
    image: "nginx:alpine",
    serverId: "demo-id-1",
    appId: "demo-id-14",
    status: "running",
    cpu: 41.2,
    memoryMb: 1204,
    memoryLimitMb: 2048,
    ports: "0.0.0.0:8070 → 8070/tcp",
    createdAt: ago(1440),
    restartCount: 3,
    cpuBase: 41.2,
    memoryBase: 1204,
  },
  {
    id: "demo-id-15",
    name: "Demo resource 11",
    image: "nginx:alpine",
    serverId: "demo-id-2",
    appId: "demo-id-16",
    status: "running",
    cpu: 3.1,
    memoryMb: 256,
    memoryLimitMb: 512,
    ports: "0.0.0.0:4000 → 3000/tcp",
    createdAt: ago(300),
    restartCount: 0,
    cpuBase: 3.1,
    memoryBase: 256,
  },
  {
    id: "demo-id-17",
    name: "Demo resource 12",
    image: "nginx:alpine",
    serverId: "demo-id-4",
    appId: "demo-id-18",
    status: "exited",
    cpu: 0,
    memoryMb: 0,
    memoryLimitMb: 1024,
    ports: "0.0.0.0:7700 → 7700/tcp",
    createdAt: ago(610),
    restartCount: 1,
    cpuBase: 0,
    memoryBase: 0,
  },
  {
    id: "demo-id-19",
    name: "Demo resource 13",
    image: "nginx:alpine",
    serverId: "demo-id-1",
    status: "running",
    cpu: 1.8,
    memoryMb: 174,
    memoryLimitMb: 512,
    ports: "6379/tcp",
    createdAt: ago(86400),
    restartCount: 0,
    cpuBase: 1.8,
    memoryBase: 174,
  },
  {
    id: "demo-id-20",
    name: "Demo resource 14",
    image: "nginx:alpine",
    serverId: "demo-id-1",
    status: "running",
    cpu: 8.9,
    memoryMb: 1560,
    memoryLimitMb: 4096,
    ports: "3306/tcp",
    createdAt: ago(86400),
    restartCount: 0,
    cpuBase: 8.9,
    memoryBase: 1560,
  },
  {
    id: "demo-id-21",
    name: "Demo resource 15",
    image: "nginx:alpine",
    serverId: "demo-id-4",
    status: "running",
    cpu: 22.7,
    memoryMb: 214,
    memoryLimitMb: 512,
    ports: "0.0.0.0:80 → 80/tcp, 0.0.0.0:443 → 443/tcp",
    createdAt: ago(2880),
    restartCount: 0,
    cpuBase: 22.7,
    memoryBase: 214,
  },
  {
    id: "demo-id-22",
    name: "Demo resource 16",
    image: "nginx:alpine",
    serverId: "demo-id-5",
    status: "exited",
    cpu: 0,
    memoryMb: 0,
    memoryLimitMb: 512,
    ports: "—",
    createdAt: ago(2100),
    restartCount: 2,
    cpuBase: 0,
    memoryBase: 0,
  },
  {
    id: "demo-id-23",
    name: "Demo resource 17",
    image: "nginx:alpine",
    serverId: "demo-id-5",
    status: "exited",
    cpu: 0,
    memoryMb: 0,
    memoryLimitMb: 256,
    ports: "—",
    createdAt: ago(600),
    restartCount: 0,
    cpuBase: 0,
    memoryBase: 0,
  },
];

const apps: App[] = [
  {
    id: "demo-id-7",
    name: "Demo resource 18",
    description: "Synthetic application record.",
    stack: "Next.js 15 · Node.js 20",
    env: "production",
    version: "v3.8.2",
    image: "nginx:alpine",
    domain: "service-2.example.test",
    status: "healthy",
    replicas: 2,
    healthyReplicas: 2,
    serverIds: ["demo-id-1", "demo-id-2"],
    containerIds: ["demo-id-6", "demo-id-8"],
    lastDeployedAt: ago(126),
    updatedBy: "Demo operator",
  },
  {
    id: "demo-id-10",
    name: "Demo resource 19",
    description: "Synthetic application record.",
    stack: "Node.js 20 · Fastify",
    env: "production",
    version: "v2.4.1",
    image: "nginx:alpine",
    domain: "service-3.example.test/orders",
    status: "healthy",
    replicas: 2,
    healthyReplicas: 2,
    serverIds: ["demo-id-1", "demo-id-2"],
    containerIds: ["demo-id-9"],
    lastDeployedAt: ago(25),
    updatedBy: "Demo operator",
  },
  {
    id: "demo-id-12",
    name: "Demo resource 20",
    description: "Synthetic application record.",
    stack: "Python 3.12 · FastAPI",
    env: "production",
    version: "v1.9.0",
    image: "nginx:alpine",
    domain: "service-3.example.test/users",
    status: "healthy",
    replicas: 1,
    healthyReplicas: 1,
    serverIds: ["demo-id-2"],
    containerIds: ["demo-id-11"],
    lastDeployedAt: ago(1500),
    updatedBy: "Demo operator",
  },
  {
    id: "demo-id-14",
    name: "Demo resource 21",
    description: "Synthetic application record.",
    stack: "Node.js 20 · NestJS",
    env: "production",
    version: "v4.2.0",
    image: "nginx:alpine",
    domain: "service-4.example.test",
    status: "degraded",
    replicas: 2,
    healthyReplicas: 1,
    serverIds: ["demo-id-1"],
    containerIds: ["demo-id-13"],
    lastDeployedAt: ago(1440),
    updatedBy: "Demo operator",
  },
  {
    id: "demo-id-16",
    name: "Demo resource 22",
    description: "Synthetic application record.",
    stack: "Next.js 15 · TypeScript",
    env: "staging",
    version: "v2.1.5",
    image: "nginx:alpine",
    domain: "service-5.example.test",
    status: "healthy",
    replicas: 1,
    healthyReplicas: 1,
    serverIds: ["demo-id-2"],
    containerIds: ["demo-id-15"],
    lastDeployedAt: ago(300),
    updatedBy: "Demo operator",
  },
  {
    id: "demo-id-18",
    name: "Demo resource 23",
    description: "Synthetic application record.",
    stack: "Rust · Meilisearch",
    env: "production",
    version: "v0.9.3",
    image: "nginx:alpine",
    domain: "service-6.example.test",
    status: "stopped",
    replicas: 1,
    healthyReplicas: 0,
    serverIds: ["demo-id-4"],
    containerIds: ["demo-id-17"],
    lastDeployedAt: ago(600),
    updatedBy: "Demo operator",
  },
];

function step(name: string, startedAt: string, durationSec: number): DeployStep {
  return { name, status: "success", startedAt, durationSec };
}

function seededDeployment(opts: {
  id: string;
  appId: string;
  appName: string;
  version: string;
  previousVersion: string;
  env: Deployment["env"];
  status: Deployment["status"];
  operator: string;
  minutesAgo: number;
  durationSec: number;
  type?: Deployment["type"];
  commit: string;
}): Deployment {
  const startedMs = seedNow - opts.minutesAgo * MIN;
  const names =
    opts.type === "rollback"
      ? ["锁定目标版本", "拉取历史镜像", "替换容器", "健康检查"]
      : ["拉取代码", "构建镜像", "推送镜像", "替换容器", "健康检查"];
  const perStep = opts.durationSec / names.length;
  const steps = names.map((name, index) =>
    step(
      name,
      new Date(startedMs + index * perStep * 1000).toISOString(),
      Math.round(perStep),
    ),
  );
  if (opts.status === "failed") {
    steps[steps.length - 1] = {
      ...steps[steps.length - 1],
      status: "failed",
    };
  }
  return {
    id: opts.id,
    appId: opts.appId,
    appName: opts.appName,
    version: opts.version,
    previousVersion: opts.previousVersion,
    env: opts.env,
    type: opts.type ?? "deploy",
    status: opts.status,
    operator: opts.operator,
    strategy: "rolling",
    commit: opts.commit,
    startedAt: new Date(startedMs).toISOString(),
    finishedAt: new Date(startedMs + opts.durationSec * 1000).toISOString(),
    durationSec: opts.durationSec,
    etaSec: opts.durationSec,
    steps,
    logs: [
      {
        ts: new Date(startedMs).toISOString(),
        level: "info",
        message: `开始${opts.type === "rollback" ? "回滚" : "部署"} ${opts.appName} ${opts.version}（滚动发布）`,
      },
      {
        ts: new Date(startedMs + opts.durationSec * 500).toISOString(),
        level: "info",
        message: `镜像 service-1.example.test/${opts.appId}:${opts.version.replace("v", "")} 已就绪`,
      },
      {
        ts: new Date(startedMs + opts.durationSec * 1000).toISOString(),
        level: opts.status === "failed" ? "error" : "info",
        message:
          opts.status === "failed"
            ? "健康检查失败：/healthz 连续 3 次返回 502，部署终止"
            : opts.status === "rolled_back"
              ? "部署成功，随后由人工触发回滚"
              : "健康检查通过，容器已接管流量",
      },
    ],
  };
}

const deployments: Deployment[] = [
  seededDeployment({
    id: "demo-id-24",
    appId: "demo-id-10",
    appName: "Demo application",
    version: "v2.4.1",
    previousVersion: "v2.4.0",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 25,
    durationSec: 46,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-25",
    appId: "demo-id-7",
    appName: "Demo application",
    version: "v3.8.2",
    previousVersion: "v3.8.1",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 126,
    durationSec: 72,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-26",
    appId: "demo-id-16",
    appName: "Demo application",
    version: "v2.1.5",
    previousVersion: "v2.1.4",
    env: "staging",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 300,
    durationSec: 58,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-27",
    appId: "demo-id-14",
    appName: "Demo application",
    version: "v4.2.0",
    previousVersion: "v4.1.9",
    env: "production",
    status: "failed",
    operator: "Demo operator",
    minutesAgo: 1440,
    durationSec: 91,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-28",
    appId: "demo-id-12",
    appName: "Demo application",
    version: "v1.9.0",
    previousVersion: "v1.8.6",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 1500,
    durationSec: 64,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-29",
    appId: "demo-id-18",
    appName: "Demo application",
    version: "v0.9.3",
    previousVersion: "v0.9.2",
    env: "production",
    status: "rolled_back",
    operator: "Demo operator",
    minutesAgo: 2900,
    durationSec: 51,
    type: "rollback",
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-30",
    appId: "demo-id-10",
    appName: "Demo application",
    version: "v2.4.0",
    previousVersion: "v2.3.7",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 3300,
    durationSec: 49,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-31",
    appId: "demo-id-7",
    appName: "Demo application",
    version: "v3.8.1",
    previousVersion: "v3.8.0",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 4400,
    durationSec: 70,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-32",
    appId: "demo-id-14",
    appName: "Demo application",
    version: "v4.1.9",
    previousVersion: "v4.1.8",
    env: "production",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 4520,
    durationSec: 83,
    commit: "0000000",
  }),
  seededDeployment({
    id: "demo-id-33",
    appId: "demo-id-16",
    appName: "Demo application",
    version: "v2.1.4",
    previousVersion: "v2.1.3",
    env: "staging",
    status: "success",
    operator: "Demo operator",
    minutesAgo: 5800,
    durationSec: 55,
    commit: "0000000",
  }),
];

const logTemplates: Array<{
  level: LogLevel;
  source: LogSource;
  target: string;
  messages: string[];
}> = [
  {
    level: "info",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "warn",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "error",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "app",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "container",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "container",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "info",
    source: "container",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "debug",
    source: "server",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "warn",
    source: "server",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
  {
    level: "error",
    source: "server",
    target: "demo-service",
    messages: [
      "Synthetic monitoring event.",

    ],
  },
];

function hashNoise(seed: number): number {
  const x = Math.sin(seed * 91.7 + 13.3) * 43758.5453;
  return x - Math.floor(x);
}

function seedLogs(): LogEntry[] {
  const entries: LogEntry[] = [];
  let seq = 1;
  for (let i = 0; i < 130; i++) {
    const template = logTemplates[Math.floor(hashNoise(i * 7 + 2) * logTemplates.length)];
    const message =
      template.messages[Math.floor(hashNoise(i * 13 + 5) * template.messages.length)];
    const minutesAgo = 2 + hashNoise(i * 3 + 9) * 58;
    entries.push({
      id: `log-${seq++}`,
      ts: new Date(seedNow - minutesAgo * MIN).toISOString(),
      level: template.level,
      source: template.source,
      target: template.target,
      message,
    });
  }
  entries.push({
    id: `log-${seq++}`,
    ts: ago(24),
    level: "info",
    source: "deploy",
    target: "demo-service",
    message: "Synthetic monitoring event.",
  });
  return entries.sort((a, b) => (a.ts < b.ts ? 1 : -1));
}

export function createSeedState(): StoreState {
  return {
    servers,
    containers,
    apps,
    deployments,
    logs: seedLogs(),
    seq: 1050,
    lastLogTick: seedNow,
  };
}

export const seedAlerts: Alert[] = [
  {
    id: "demo-id-34",
    level: "critical",
    title: "Demo alert",
    detail: "Synthetic monitoring event.",
    time: ago(12),
    serverId: "demo-id-3",
  },
  {
    id: "demo-id-35",
    level: "warning",
    title: "Demo alert",
    detail: "Synthetic monitoring event.",
    time: ago(38),
    serverId: "demo-id-4",
  },
  {
    id: "demo-id-36",
    level: "warning",
    title: "Demo alert",
    detail: "Synthetic monitoring event.",
    time: ago(64),
    serverId: "demo-id-4",
  },
  {
    id: "demo-id-37",
    level: "info",
    title: "Demo alert",
    detail: "Synthetic monitoring event.",
    time: ago(180),
  },
];
