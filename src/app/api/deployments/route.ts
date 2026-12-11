import { NextResponse } from "next/server";
import { listDeployments } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const appId = new URL(request.url).searchParams.get("appId") ?? undefined;
  return NextResponse.json({ deployments: listDeployments(appId) });
}
