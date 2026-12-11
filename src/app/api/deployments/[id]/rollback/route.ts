import { NextResponse } from "next/server";
import { rollbackDeployment } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const result = rollbackDeployment(id);
  if (!result.ok) {
    return NextResponse.json({ message: result.message }, { status: result.status });
  }
  return NextResponse.json({
    message: result.message,
    deployment: result.deployment,
  });
}
