# Harbor Console · 轻量级服务器与应用部署管理平台

Harbor Console 是一个面向中小团队的**简化版应用部署控制台**：把服务器、Docker 容器、应用发布、运行监控、日志与回滚集中在一个界面里管理，而不只是"用 Docker 把项目跑起来"。

项目默认运行在**安全模拟模式**：节点指标、容器动作与部署流水线由内置模拟引擎生成，不会执行任何真实 Shell 命令。接入真实环境需要按文末「安全边界」一节自行扩展 Agent 层。

> 演示数据（节点、应用、域名、日志）均为虚构内容。

## 功能

- **集群仪表盘**：在线节点、运行容器、健康应用、今日部署；CPU / 内存 / 磁盘趋势图；资源环形图；活跃告警；节点状态。
- **服务器管理**：节点在线状态、心跳、系统信息、算力与资源水位、标签、容器与节点日志入口。
- **Docker 容器管理**：容器列表、状态筛选、节点筛选、资源占用、端口映射；启动 / 停止 / 重启；实时日志抽屉。
- **应用部署**：应用卡片（版本、副本、域名、最近发布）；填写版本号与发布策略（滚动 / 重建）后发起部署；启动 / 停止 / 重启。
- **部署流水线**：5 步发布流程（拉取代码 → 构建镜像 → 推送镜像 → 替换容器 → 健康检查），进度与执行日志实时推进。
- **部署历史与回滚**：按状态 / 应用 / 关键字检索；详情抽屉展示步骤时间线与日志；一键回滚到上一版本并生成新的回滚任务。
- **监控中心**：按节点的 CPU / 内存曲线、节点资源对比、Top 进程、节点明细。
- **日志中心**：应用 / 容器 / 服务器 / 部署四类日志聚合，来源与级别过滤、关键字搜索、实时跟随与暂停。

## 技术栈

| 层次 | 选型 |
| --- | --- |
| 前端框架 | Next.js 15（App Router）+ React 19 + TypeScript |
| 样式 | Tailwind CSS 3 |
| 图表 | ECharts 5（封装为客户端组件，自适应尺寸） |
| 图标 | lucide-react |
| 服务端 | Next.js Route Handlers（Node.js 运行时） |
| 数据 | 进程内模拟引擎（种子数据 + 状态机 + 指标生成器） |
| 设计参考 | Docker / Linux Shell 语义（镜像、容器、滚动发布、健康检查） |

## 快速开始

要求 Node.js ≥ 20。

```bash
npm install
npm run dev        # http://localhost:3000
```

生产构建：

```bash
npm run build
npm run start
```

类型检查：

```bash
npm run typecheck
```

## 页面与路由

| 路由 | 说明 |
| --- | --- |
| `/` | 集群仪表盘 |
| `/servers` | 服务器节点 |
| `/containers` | Docker 容器（支持 `?server=srv-xxx` 预筛选） |
| `/apps` | 应用与部署入口 |
| `/deployments` | 部署历史、详情与回滚 |
| `/monitoring` | 监控中心 |
| `/logs` | 日志中心（支持 `?target=...` 预筛选） |

## API

所有接口位于 `src/app/api`，返回 JSON：

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/overview?range=1h` | 仪表盘聚合数据（统计、集群指标、趋势、告警、近期部署） |
| GET | `/api/servers` | 节点列表 |
| GET | `/api/containers` | 容器列表 |
| POST | `/api/containers/:id/actions` | `{ "action": "start" \| "stop" \| "restart" }` |
| GET | `/api/apps` | 应用列表 |
| POST | `/api/apps/:id/actions` | `start` / `stop` / `restart` / `deploy`（可带 `version`、`strategy`） |
| POST | `/api/apps/:id/deployments` | 发起部署 |
| GET | `/api/deployments?appId=` | 部署历史 |
| GET | `/api/deployments/:id` | 部署详情（步骤 + 日志） |
| POST | `/api/deployments/:id/rollback` | 回滚到该记录的上一版本 |
| GET | `/api/logs?target=&level=&source=&limit=` | 日志与来源统计 |
| GET | `/api/metrics?range=30m\|1h\|6h\|24h` | 监控数据 |

## 目录结构

```
src/
├─ app/
│  ├─ layout.tsx / globals.css / icon.svg
│  ├─ page.tsx                  # 仪表盘
│  ├─ servers|containers|apps|deployments|monitoring|logs/
│  └─ api/                      # Route Handlers
├─ components/
│  ├─ layout/                   # 侧边栏、顶栏
│  ├─ EChart.tsx Ring.tsx LogLines.tsx
│  ├─ Modal.tsx Drawer.tsx Toast.tsx StatusBadge.tsx
│  └─ ui.tsx                    # Card / Button / Badge / Progress / StatCard 等
└─ lib/
   ├─ types.ts                  # 领域模型
   ├─ seed.ts                   # 种子数据与历史记录
   ├─ store.ts                  # 模拟引擎：动作、部署推进、回滚、日志流
   ├─ metrics.ts                # 时间序列生成
   ├─ charts.ts                 # ECharts 配置
   ├─ format.ts                 # 状态文案、时间与颜色
   └─ useApi.ts                 # 轮询数据 Hook 与 POST 封装
```

## 演示行为说明

- 状态保存在服务端进程内存中，**重启服务后恢复为种子数据**。
- 新建部署约 14 秒完成，回滚约 10 秒；期间页面轮询会自动展示步骤推进与日志。
- 仪表盘 / 监控每 5 秒刷新，应用与部署每 3 秒，容器与日志每 3.5～4 秒。
- 进行中的部署会阻止同一应用的重启、停止、再次部署，接口返回 `409`。
- 停止生产应用会弹出二次确认；生产环境部署弹窗带风险提示。

## 安全边界（接入真实环境前必读）

控制台天然涉及服务器权限与命令执行，当前实现刻意将执行层隔离在模拟引擎内。若要接入真实节点，至少需要：

1. **独立 Agent**：节点侧运行最小权限 Agent，控制台只与 Agent 通信，不直接开放 SSH shell。
2. **动作白名单**：仅允许 `docker ps / pull / start / stop / restart / inspect` 等固定动作，参数由服务端模板生成，禁止拼接用户输入（防命令注入）。
3. **身份与权限**：登录鉴权 + RBAC（只读 / 发布 / 管理员），生产环境发布需审批。
4. **审计与幂等**：记录操作人、目标、结果；部署任务加锁，避免并发重复发布。
5. **隔离与凭据**：Agent 使用短期凭据；容器按项目隔离网络与资源配额；禁止在控制台存储明文密钥。
6. **网络边界**：控制台与 Agent 之间使用 mTLS，管理端口不对公网暴露。

## 可扩展方向

- 接入真实 Docker Engine / Kubernetes API，替换 `lib/store.ts` 的模拟动作。
- 增加 Git 仓库接入、Webhook 触发、多环境审批流。
- 监控数据落地时序库（Prometheus / VictoriaMetrics），指标与告警走真实数据源。
- 部署失败自动回滚与通知（企业微信 / 飞书 / 邮件）。
