import { NextResponse } from "next/server";
import { getLogs, getLogTargets } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const limitRaw = Number(params.get("limit"));
  return NextResponse.json({
    logs: getLogs({
      target: params.get("target") ?? undefined,
      level: params.get("level") ?? undefined,
      source: params.get("source") ?? undefined,
      limit: Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 400) : 120,
    }),
    targets: getLogTargets(),
  });
}
