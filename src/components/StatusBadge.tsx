import type { StatusMeta } from "@/lib/format";
import { Badge } from "./ui";

export default function StatusBadge({
  meta,
  pulse = false,
}: {
  meta: StatusMeta;
  pulse?: boolean;
}) {
  const tone = meta.tone;
  return (
    <Badge tone={tone}>
      <span className="relative flex h-1.5 w-1.5">
        {pulse ? (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-60 ${meta.dot}`}
          />
        ) : null}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      </span>
      {meta.label}
    </Badge>
  );
}
