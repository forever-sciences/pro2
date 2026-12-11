import type { MetricPoint } from "./types";

export type RangeKey = "30m" | "1h" | "6h" | "24h";

const RANGE_CONFIG: Record<RangeKey, { points: number; stepMs: number }> = {
  "30m": { points: 30, stepMs: 60_000 },
  "1h": { points: 60, stepMs: 60_000 },
  "6h": { points: 72, stepMs: 300_000 },
  "24h": { points: 96, stepMs: 900_000 },
};

export function isRangeKey(value: string | null): value is RangeKey {
  return value !== null && value in RANGE_CONFIG;
}

function hashNoise(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function clamp(value: number, min = 2, max = 98): number {
  return Math.min(max, Math.max(min, value));
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function labelFor(time: number, range: RangeKey): string {
  const d = new Date(time);
  if (range === "24h") {
    return `${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:00`;
  }
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function buildSeries(
  range: RangeKey,
  base: { cpu: number; memory: number; disk: number },
  now = Date.now(),
): MetricPoint[] {
  const { points, stepMs } = RANGE_CONFIG[range];
  const series: MetricPoint[] = [];

  for (let i = points - 1; i >= 0; i--) {
    const time = now - i * stepMs;
    const bucket = Math.floor(time / stepMs);
    const drift = Math.sin(time / (stepMs * 6.5));

    const cpu =
      clamp(base.cpu + drift * 9 + (hashNoise(bucket * 3 + 1) - 0.5) * 14);
    const memory =
      clamp(base.memory + drift * 4 + (hashNoise(bucket * 3 + 2) - 0.5) * 6);
    const disk =
      clamp(base.disk + (hashNoise(bucket * 3 + 3) - 0.5) * 2, 1, 99);

    series.push({
      label: labelFor(time, range),
      cpu: Math.round(cpu * 10) / 10,
      memory: Math.round(memory * 10) / 10,
      disk: Math.round(disk * 10) / 10,
    });
  }

  return series;
}
