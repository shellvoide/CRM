/**
 * Headless funding-scout run — for cron / CI.
 *
 *   npm run agent:run -- --sector AI --region Europe --lookback 14 --limit 6
 *
 * Loads .env, runs one agent to completion, prints a summary. Schedule it
 * (e.g. cron) to keep the CRM topped up with fresh raises automatically.
 */
import { executeRun, type FundingRunParams } from "../lib/agent/fundingAgent";
import { prisma } from "../lib/db";

// Node 20.6+ / 24: load .env into process.env for this standalone process.
try {
  process.loadEnvFile?.();
} catch {
  /* .env optional */
}

function parseArgs(argv: string[]): FundingRunParams {
  const out: FundingRunParams = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--sector") out.sector = next();
    else if (a === "--region") out.region = next();
    else if (a === "--lookback") out.lookbackDays = Number(next());
    else if (a === "--min") out.minAmountUsd = Number(next()) * 1_000_000;
    else if (a === "--limit") out.limit = Number(next());
    else if (a === "--notes") out.notes = next();
  }
  return out;
}

async function main() {
  const params = parseArgs(process.argv.slice(2));
  console.log("[scout] starting run with params:", params);

  const run = await prisma.agentRun.create({
    data: {
      agentType: "funding-scout",
      status: "RUNNING",
      params: JSON.stringify(params),
      model: process.env.AGENT_MODEL || "claude-sonnet-4-6",
    },
  });

  await executeRun(run.id, params);

  const final = await prisma.agentRun.findUnique({ where: { id: run.id } });
  console.log(
    `[scout] ${final?.status} — ${final?.companiesFound} leads, ` +
      `${final?.toolCalls} tool calls in ${((final?.durationMs ?? 0) / 1000).toFixed(0)}s`,
  );
  if (final?.summary) console.log(`[scout] ${final.summary}`);
  if (final?.error) console.error(`[scout] error: ${final.error}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
