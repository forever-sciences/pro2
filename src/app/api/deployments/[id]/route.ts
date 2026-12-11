import { NextResponse } from "next/server";
import { getDeploymentDetail } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const deployment = getDeploymentDetail(id);
  if (!deployment) {
    return NextResponse.json({ message: "部署记录不存在" }, { status: 404 });
  }
  return NextResponse.json({ deployment });
}
