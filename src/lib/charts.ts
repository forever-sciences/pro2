import type { EChartsOption } from "echarts";
import type { MetricPoint, MetricsData } from "./types";

export const PALETTE = ["#38bdf8", "#a78bfa", "#34d399", "#fbbf24", "#fb7185", "#60a5fa"];

const AXIS_LABEL = {
  color: "#6f8299",
  fontSize: 11,
  fontFamily: "JetBrains Mono, monospace",
};

const SPLIT_LINE = { lineStyle: { color: "rgba(31,45,60,0.75)" } };

const TOOLTIP = {
  backgroundColor: "#0d151f",
  borderColor: "#22303f",
  borderWidth: 1,
  textStyle: { color: "#dbe7f3", fontSize: 12 },
  padding: [8, 12] as [number, number],
  axisPointer: { lineStyle: { color: "#38bdf8", opacity: 0.4 } },
};

function areaGradient(color: string) {
  return {
    type: "linear" as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: `${color}38` },
      { offset: 1, color: `${color}00` },
    ],
  };
}

export function resourceTrendOption(points: MetricPoint[]): EChartsOption {
  const meta = [
    { key: "cpu" as const, name: "CPU", color: PALETTE[0] },
    { key: "memory" as const, name: "内存", color: PALETTE[1] },
    { key: "disk" as const, name: "磁盘", color: PALETTE[2] },
  ];

  return {
    tooltip: { ...TOOLTIP, trigger: "axis", valueFormatter: (v) => `${v}%` },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 8,
      itemHeight: 8,
      icon: "circle",
      textStyle: { color: "#8296ab", fontSize: 11 },
    },
    grid: { top: 34, right: 14, bottom: 24, left: 40 },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: points.map((p) => p.label),
      axisLine: { lineStyle: { color: "#1f2c3b" } },
      axisTick: { show: false },
      axisLabel: { ...AXIS_LABEL, interval: Math.max(0, Math.floor(points.length / 8) - 1) },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      axisLabel: { ...AXIS_LABEL, formatter: "{value}%" },
      splitLine: SPLIT_LINE,
    },
    series: meta.map((m) => ({
      name: m.name,
      type: "line" as const,
      smooth: true,
      symbol: "none",
      lineStyle: { width: 2, color: m.color },
      itemStyle: { color: m.color },
      areaStyle: { color: areaGradient(m.color) },
      emphasis: { disabled: true },
      data: points.map((p) => p[m.key]),
    })),
    animationDuration: 500,
    animationDurationUpdate: 600,
  };
}

export function nodeLinesOption(
  nodes: MetricsData["nodeSeries"],
  metric: "cpu" | "memory",
): EChartsOption {
  const label = metric === "cpu" ? "CPU" : "内存";
  const labels = nodes[0]?.series.map((p) => p.label) ?? [];

  return {
    tooltip: {
      ...TOOLTIP,
      trigger: "axis",
      valueFormatter: (v) => `${v}%`,
    },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 8,
      itemHeight: 8,
      icon: "circle",
      textStyle: { color: "#8296ab", fontSize: 11 },
    },
    grid: { top: 34, right: 14, bottom: 24, left: 40 },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: labels,
      axisLine: { lineStyle: { color: "#1f2c3b" } },
      axisTick: { show: false },
      axisLabel: { ...AXIS_LABEL, interval: Math.max(0, Math.floor(labels.length / 6) - 1) },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      name: `${label} %`,
      nameTextStyle: { color: "#5d7189", fontSize: 10, align: "right" },
      axisLabel: { ...AXIS_LABEL, formatter: "{value}%" },
      splitLine: SPLIT_LINE,
    },
    series: nodes.map((node, index) => ({
      name: node.name,
      type: "line" as const,
      smooth: true,
      symbol: "none",
      lineStyle: { width: 2, color: PALETTE[index % PALETTE.length] },
      itemStyle: { color: PALETTE[index % PALETTE.length] },
      emphasis: { disabled: true },
      data: node.series.map((p) => p[metric]),
    })),
    animationDuration: 500,
    animationDurationUpdate: 600,
  };
}

export function serverBarOption(
  perServer: MetricsData["perServer"],
): EChartsOption {
  const meta = [
    { key: "cpu" as const, name: "CPU", color: PALETTE[0] },
    { key: "memory" as const, name: "内存", color: PALETTE[1] },
    { key: "disk" as const, name: "磁盘", color: PALETTE[2] },
  ];

  return {
    tooltip: {
      ...TOOLTIP,
      trigger: "axis",
      axisPointer: { type: "shadow" },
      valueFormatter: (v) => `${v}%`,
    },
    legend: {
      top: 0,
      right: 0,
      itemWidth: 8,
      itemHeight: 8,
      icon: "circle",
      textStyle: { color: "#8296ab", fontSize: 11 },
    },
    grid: { top: 34, right: 14, bottom: 24, left: 40 },
    xAxis: {
      type: "category",
      data: perServer.map((s) => s.name),
      axisLine: { lineStyle: { color: "#1f2c3b" } },
      axisTick: { show: false },
      axisLabel: { ...AXIS_LABEL, fontSize: 10, interval: 0, rotate: perServer.length > 5 ? 20 : 0 },
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      axisLabel: { ...AXIS_LABEL, formatter: "{value}%" },
      splitLine: SPLIT_LINE,
    },
    series: meta.map((m) => ({
      name: m.name,
      type: "bar" as const,
      barWidth: 10,
      itemStyle: { color: m.color, borderRadius: [3, 3, 0, 0] },
      emphasis: { disabled: true },
      data: perServer.map((s) => s[m.key]),
    })),
    animationDuration: 500,
    animationDurationUpdate: 600,
  };
}
