import { NextResponse } from "next/server";
import { deployApp } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: { version?: string; strategy?: "rolling" | "recreate" } = {};
  try {
    body = await request.json();
  } catch {
    // 允许空请求体，版本号自动递增
  }
  const result = deployApp(id, {
    version: body.version,
    strategy: body.strategy,
  });
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({
    message: result.message,
    deployment: result.deployment,
  });
}
