export type ServerStatus = "online" | "warning" | "offline";
export type ContainerStatus = "running" | "exited" | "restarting" | "paused";
export type AppEnv = "production" | "staging" | "development";
export type AppStatus = "healthy" | "degraded" | "stopped" | "deploying";
export type DeploymentStatus =
  | "pending"
  | "deploying"
  | "success"
  | "failed"
  | "rolled_back";
export type LogLevel = "debug" | "info" | "warn" | "error";
export type LogSource = "app" | "container" | "server" | "deploy";

export interface Server {
  id: string;
  name: string;
  host: string;
  ip: string;
  region: string;
  role: string;
  os: string;
  status: ServerStatus;
  cpu: number;
  memory: number;
  disk: number;
  cpuCores: number;
  memoryGb: number;
  diskGb: number;
  uptimeDays: number;
  containers: number;
  tags: string[];
  lastHeartbeatSec: number;
}

export interface Container {
  id: string;
  name: string;
  image: string;
  serverId: string;
  appId?: string;
  status: ContainerStatus;
  cpu: number;
  memoryMb: number;
  memoryLimitMb: number;
  ports: string;
  createdAt: string;
  restartCount: number;
}

export interface App {
  id: string;
  name: string;
  description: string;
  stack: string;
  env: AppEnv;
  version: string;
  image: string;
  domain: string;
  status: AppStatus;
  replicas: number;
  healthyReplicas: number;
  serverIds: string[];
  containerIds: string[];
  lastDeployedAt: string;
  updatedBy: string;
}

export interface DeployStep {
  name: string;
  status: "pending" | "running" | "success" | "failed";
  startedAt?: string;
  durationSec?: number;
}

export interface LogLine {
  ts: string;
  level: LogLevel;
  message: string;
}

export interface Deployment {
  id: string;
  appId: string;
  appName: string;
  version: string;
  previousVersion: string;
  env: AppEnv;
  type: "deploy" | "rollback";
  status: DeploymentStatus;
  operator: string;
  strategy: "rolling" | "recreate";
  commit: string;
  startedAt: string;
  finishedAt?: string;
  durationSec?: number;
  etaSec: number;
  steps: DeployStep[];
  logs: LogLine[];
}

export interface LogEntry {
  id: string;
  ts: string;
  level: LogLevel;
  source: LogSource;
  target: string;
  message: string;
}

export interface Alert {
  id: string;
  level: "critical" | "warning" | "info";
  title: string;
  detail: string;
  time: string;
  serverId?: string;
}

export interface OverviewStats {
  serversOnline: number;
  serversTotal: number;
  containersRunning: number;
  containersTotal: number;
  appsHealthy: number;
  appsTotal: number;
  deploymentsToday: number;
  failedToday: number;
}

export interface MetricPoint {
  label: string;
  cpu: number;
  memory: number;
  disk: number;
}

export interface OverviewData {
  stats: OverviewStats;
  cluster: { cpu: number; memory: number; disk: number };
  series: MetricPoint[];
  servers: Server[];
  alerts: Alert[];
  deployments: Deployment[];
}

export interface MetricsData {
  range: string;
  series: MetricPoint[];
  perServer: {
    serverId: string;
    name: string;
    status: ServerStatus;
    cpu: number;
    memory: number;
    disk: number;
  }[];
  nodeSeries: {
    serverId: string;
    name: string;
    series: MetricPoint[];
  }[];
  topProcesses: {
    pid: number;
    name: string;
    server: string;
    cpu: number;
    memory: number;
  }[];
}

export interface DeploymentDetail extends Deployment {
  appDomain: string;
  appStack: string;
}
