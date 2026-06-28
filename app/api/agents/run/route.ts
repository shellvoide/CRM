import { NextResponse } from "next/server";
import { z } from "zod";
import { startFundingRun } from "@/lib/agent/fundingAgent";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BodySchema = z.object({
  sector: z.string().optional(),
  region: z.string().optional(),
  lookbackDays: z.number().int().positive().max(365).optional(),
  minAmountUsd: z.number().nonnegative().optional(),
  limit: z.number().int().positive().max(25).optional(),
  notes: z.string().max(2000).optional(),
});

export async function POST(req: Request) {
  // Optional shared-secret gate (used by cron triggers).
  const secret = process.env.AGENT_RUN_SECRET;
  if (secret) {
    const provided = req.headers.get("x-agent-secret");
    if (provided !== secret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const parsed = BodySchema.safeParse(body ?? {});
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid params", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  try {
    const runId = await startFundingRun(parsed.data);
    return NextResponse.json({ runId }, { status: 202 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to start run" },
      { status: 500 },
    );
  }
}
