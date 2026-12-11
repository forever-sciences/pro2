import { NextResponse } from "next/server";
import { listServers } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ servers: listServers() });
}
