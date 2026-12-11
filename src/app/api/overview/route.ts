import { NextResponse } from "next/server";
import { getOverview } from "@/lib/store";
import { isRangeKey } from "@/lib/metrics";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const range = new URL(request.url).searchParams.get("range");
  return NextResponse.json(getOverview(isRangeKey(range) ? range : "1h"));
}
