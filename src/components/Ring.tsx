export default function Ring({
  value,
  label,
  sublabel,
  color = "#38bdf8",
  size = 108,
  thickness = 8,
}: {
  value: number;
  label: string;
  sublabel?: string;
  color?: string;
  size?: number;
  thickness?: number;
}) {
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, value));
  const offset = circumference * (1 - clamped / 100);

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={thickness}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 700ms ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[19px] font-semibold tabular-nums text-ink">
            {clamped.toFixed(1)}
            <span className="ml-0.5 text-[11px] font-normal text-muted">%</span>
          </span>
          {sublabel ? (
            <span className="mt-0.5 text-[10px] text-muted">{sublabel}</span>
          ) : null}
        </div>
      </div>
      <span className="text-[12px] text-muted">{label}</span>
    </div>
  );
}
