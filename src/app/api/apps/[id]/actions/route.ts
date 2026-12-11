import { NextResponse } from "next/server";
import { appAction, deployApp } from "@/lib/store";

export const dynamic = "force-dynamic";

type Action = "start" | "stop" | "restart" | "deploy";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: {
    action?: Action;
    version?: string;
    strategy?: "rolling" | "recreate";
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "请求体不是合法 JSON" }, { status: 400 });
  }

  if (body.action === "deploy") {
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

  if (!body.action || !["start", "stop", "restart"].includes(body.action)) {
    return NextResponse.json(
      { message: "action 必须为 start/stop/restart/deploy" },
      { status: 400 },
    );
  }

  const result = appAction(id, body.action);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({
    message: result.message,
    deployment: result.deployment,
  });
}
