import { NextResponse } from "next/server";
import { listContainers } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ containers: listContainers() });
}
