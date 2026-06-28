/**
 * Funding-scout runner — the "background agent".
 *
 * Orchestrates one agent run: builds the prompt from the operator's
 * params, drives the SDK tool-use loop, streams the transcript into the
 * AgentRun row, and records every company the model confirms.
 *
 * Faithful-but-tiny echo of klue's `runKlueAgent`: a runner that reaches
 * the model only through the SDK abstraction and persists a transcript.
 */
import { prisma } from "@/lib/db";
import { getAgentSdk, getAgentModel } from "./registry";
import { buildFundingTools, type ToolCounters } from "./tools";
import type { AgentEvent } from "./types";

export interface FundingRunParams {
  sector?: string;
  region?: string;
  lookbackDays?: number;
  minAmountUsd?: number;
  /** Target number of companies to surface. */
  limit?: number;
  /** Extra free-form instructions from the operator. */
  notes?: string;
}

interface TranscriptEvent {
  t: number; // ms since run start
  kind: AgentEvent["type"];
  label: string;
}

const SYSTEM_PROMPT = `You are FundingScout, a research analyst embedded in a B2B sales team's CRM.
Your job: find companies that have RECENTLY announced new funding rounds and record them as leads.

Method:
1. Use the web_search tool with specific, news-style queries to find recent funding announcements.
   Iterate: try several angles (by stage, by sector, by region, by investor) rather than one query.
2. Read the results critically. Only act on announcements you can attribute to a real source URL.
3. For each distinct company you confirm raised funding, call record_company exactly once with:
   the company name, what they do, sector, HQ location, the round (stage + amount in absolute USD),
   the lead/other investors, the announcement date, and the source article URL.
4. Do not invent companies, amounts, or investors. If a detail is unknown, omit it — never guess.
5. Prefer raises that match the operator's brief (sector, region, recency, minimum size).

Stop when you have recorded the requested number of solid leads or genuinely exhausted fresh results.
Finish with a 2-3 sentence summary of what you found and any notable patterns.`;

function buildUserPrompt(p: FundingRunParams): string {
  const limit = p.limit ?? 8;
  const lines: string[] = [
    `Find up to ${limit} companies that have recently raised funding and record each as a lead.`,
  ];
  if (p.sector) lines.push(`Sector focus: ${p.sector}.`);
  if (p.region) lines.push(`Region focus: ${p.region}.`);
  lines.push(`Recency: prioritize announcements from the last ${p.lookbackDays ?? 30} days.`);
  if (p.minAmountUsd)
    lines.push(`Minimum round size: $${(p.minAmountUsd / 1_000_000).toFixed(1)}M USD.`);
  if (p.notes) lines.push(`Operator notes: ${p.notes}`);
  lines.push(
    "Begin searching now. Today's date context matters — favor the freshest announcements.",
  );
  return lines.join("\n");
}

/** Create the run row and kick off execution without blocking. Returns runId. */
export async function startFundingRun(
  params: FundingRunParams,
): Promise<string> {
  const model = getAgentModel();
  const run = await prisma.agentRun.create({
    data: {
      agentType: "funding-scout",
      status: "RUNNING",
      params: JSON.stringify(params),
      model,
    },
  });

  // Fire-and-forget: the loop continues after the HTTP response returns.
  void executeRun(run.id, params).catch(async (err) => {
    await prisma.agentRun
      .update({
        where: { id: run.id },
        data: {
          status: "ERROR",
          error: err instanceof Error ? err.message : String(err),
          finishedAt: new Date(),
        },
      })
      .catch(() => {});
  });

  return run.id;
}

/** The actual agent loop. Updates the AgentRun row as it goes. */
export async function executeRun(
  runId: string,
  params: FundingRunParams,
): Promise<void> {
  const startedAt = Date.now();
  const sdk = getAgentSdk();
  const model = getAgentModel();
  const counters: ToolCounters = { companiesFound: 0, roundsFound: 0 };
  const tools = buildFundingTools(runId, counters);
  const transcript: TranscriptEvent[] = [];

  let toolCalls = 0;
  let summary = "";
  let errorMsg: string | null = null;

  const push = (kind: AgentEvent["type"], label: string) => {
    transcript.push({ t: Date.now() - startedAt, kind, label });
    // Keep the stored transcript bounded.
    if (transcript.length > 400) transcript.splice(0, transcript.length - 400);
  };

  // Periodically flush progress so the UI poller sees live counts.
  let lastFlush = 0;
  const flush = async (status: "RUNNING" | "SUCCESS" | "ERROR") => {
    await prisma.agentRun.update({
      where: { id: runId },
      data: {
        status,
        toolCalls,
        companiesFound: counters.companiesFound,
        roundsFound: counters.roundsFound,
        log: JSON.stringify(transcript),
        summary: summary || undefined,
        error: errorMsg || undefined,
        ...(status !== "RUNNING"
          ? { finishedAt: new Date(), durationMs: Date.now() - startedAt }
          : {}),
      },
    });
  };

  try {
    for await (const ev of sdk.run({
      model,
      systemPrompt: SYSTEM_PROMPT,
      prompt: buildUserPrompt(params),
      tools,
      maxSteps: 16,
    })) {
      switch (ev.type) {
        case "start":
          push("start", `model ${ev.model} engaged`);
          break;
        case "text":
          summary = ev.text;
          push("text", ev.text.slice(0, 200));
          break;
        case "tool_call": {
          toolCalls++;
          const arg =
            ev.name === "web_search"
              ? (ev.input as { query?: string }).query ?? ""
              : (ev.input as { name?: string }).name ?? "";
          push("tool_call", `${ev.name}(${arg})`.slice(0, 200));
          break;
        }
        case "tool_result":
          push("tool_result", ev.content.slice(0, 160));
          break;
        case "done":
          push("done", `stopped: ${ev.reason} (${ev.steps} steps)`);
          break;
        case "error":
          errorMsg = ev.error;
          push("error", ev.error.slice(0, 200));
          break;
      }

      // Throttled live flush (every ~1.5s of wall time).
      if (Date.now() - lastFlush > 1500) {
        lastFlush = Date.now();
        await flush("RUNNING");
      }
    }
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : String(err);
  }

  await flush(errorMsg ? "ERROR" : "SUCCESS");
}
