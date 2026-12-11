"use client";

import { levelBg, levelColor, formatTime } from "@/lib/format";

export default function LogLines({
  lines,
  height = 320,
  empty = "暂无日志",
}: {
  lines: { ts: string; level: string; message: string }[];
  height?: number | string;
  empty?: string;
}) {
  if (lines.length === 0) {
    return (
      <div
        className="flex items-center justify-center rounded-lg border border-line bg-black/25 text-[12px] text-muted"
        style={{ height }}
      >
        {empty}
      </div>
    );
  }

  return (
    <div
      className="overflow-y-auto rounded-lg border border-line bg-[#05090f] px-3 py-2 font-mono text-[11.5px] leading-relaxed"
      style={{ height }}
    >
      {lines.map((line, index) => (
        <div
          key={`${line.ts}-${index}`}
          className="flex gap-2 border-b border-white/[0.03] py-1 last:border-0"
        >
          <span className="shrink-0 text-[#4c5f74]">{formatTime(line.ts)}</span>
          <span
            className={`h-fit shrink-0 rounded px-1 text-[9.5px] uppercase leading-4 ${levelBg[line.level] ?? "bg-white/5 text-muted"}`}
          >
            {line.level}
          </span>
          <span className={`min-w-0 break-words ${levelColor[line.level] ?? "text-ink/85"}`}>
            {line.message}
          </span>
        </div>
      ))}
    </div>
  );
}
