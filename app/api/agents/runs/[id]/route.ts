import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const run = await prisma.agentRun.findUnique({ where: { id } });
  if (!run) {
    return NextResponse.json({ error: "Run not found" }, { status: 404 });
  }
  return NextResponse.json({
    id: run.id,
    status: run.status,
    companiesFound: run.companiesFound,
    roundsFound: run.roundsFound,
    toolCalls: run.toolCalls,
    summary: run.summary,
    error: run.error,
    durationMs: run.durationMs,
    log: run.log ? JSON.parse(run.log) : [],
  });
}
