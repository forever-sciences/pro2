import { NextResponse } from "next/server";
import { containerAction } from "@/lib/store";

export const dynamic = "force-dynamic";

type Action = "start" | "stop" | "restart";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let body: { action?: Action };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "请求体不是合法 JSON" }, { status: 400 });
  }
  if (!body.action || !["start", "stop", "restart"].includes(body.action)) {
    return NextResponse.json({ message: "action 必须为 start/stop/restart" }, { status: 400 });
  }
  const result = containerAction(id, body.action);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({ message: result.message });
}
