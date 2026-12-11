import { NextResponse } from "next/server";
import { getMetrics } from "@/lib/store";
import { isRangeKey } from "@/lib/metrics";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const range = new URL(request.url).searchParams.get("range");
  return NextResponse.json(getMetrics(isRangeKey(range) ? range : "1h"));
}
