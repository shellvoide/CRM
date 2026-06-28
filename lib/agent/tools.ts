/**
 * Tools the funding-scout agent can call. A factory so each run gets
 * tools bound to its own runId (for attribution) and live counters.
 */
import { z } from "zod";
import { prisma } from "@/lib/db";
import { dedupeKey } from "@/lib/utils";
import { webSearch, SearchConfigError } from "@/lib/search";
import { tool, type AgentTool } from "./types";

export interface ToolCounters {
  companiesFound: number;
  roundsFound: number;
}

export function buildFundingTools(
  runId: string,
  counters: ToolCounters,
): AgentTool[] {
  const webSearchTool = tool(
    "web_search",
    "Search the web (news-focused) for recent startup funding announcements. " +
      "Use specific queries like 'Series A fintech funding June 2026' or " +
      "'AI startup raises seed round'. Returns title, url, snippet and date for each hit.",
    z.object({
      query: z.string().describe("The search query."),
      days: z
        .number()
        .int()
        .positive()
        .optional()
        .describe("Restrict to the last N days for recency (e.g. 30)."),
    }),
    async ({ query, days }) => {
      try {
        const results = await webSearch(query, { days, maxResults: 8 });
        if (results.length === 0) {
          return { content: `No results for "${query}".` };
        }
        const formatted = results
          .map(
            (r, i) =>
              `[${i + 1}] ${r.title}${r.publishedDate ? ` (${r.publishedDate})` : ""}\n` +
              `    ${r.url}\n    ${r.content.slice(0, 320)}`,
          )
          .join("\n\n");
        return { content: `Results for "${query}":\n\n${formatted}` };
      } catch (err) {
        if (err instanceof SearchConfigError) {
          return { content: err.message, isError: true };
        }
        return {
          content: err instanceof Error ? err.message : String(err),
          isError: true,
        };
      }
    },
  );

  const recordCompanyTool = tool(
    "record_company",
    "Save a company that recently raised funding into the CRM. Call this once " +
      "per company you confirm from search results. Always include a sourceUrl. " +
      "Amounts must be in absolute USD (e.g. 12000000 for $12M).",
    z.object({
      name: z.string().describe("Company name."),
      domain: z.string().optional().describe("Website domain, e.g. acme.ai"),
      description: z
        .string()
        .optional()
        .describe("One-sentence description of what the company does."),
      sector: z.string().optional().describe("Industry, e.g. 'AI', 'Fintech'."),
      location: z.string().optional().describe("HQ location, e.g. 'London, UK'."),
      roundType: z
        .string()
        .optional()
        .describe("Funding stage: Pre-seed, Seed, Series A, Series B, etc."),
      amountUsd: z
        .number()
        .optional()
        .describe("Round size in absolute USD (12000000 = $12M)."),
      currency: z.string().optional().describe("Original currency code, default USD."),
      announcedOn: z
        .string()
        .optional()
        .describe("Announcement date as ISO (YYYY-MM-DD)."),
      leadInvestor: z.string().optional().describe("Lead investor, if known."),
      investors: z
        .array(z.string())
        .optional()
        .describe("All named investors in the round."),
      sourceUrl: z.string().describe("URL of the article confirming the raise."),
      sourceTitle: z.string().optional().describe("Headline of the source article."),
      summary: z.string().optional().describe("Short note about the raise."),
    }),
    async (input) => {
      const key = dedupeKey(input.name);
      if (!key) return { content: "Company name was empty.", isError: true };

      const existing = await prisma.company.findUnique({
        where: { dedupeKey: key },
      });

      const company = await prisma.company.upsert({
        where: { dedupeKey: key },
        create: {
          dedupeKey: key,
          name: input.name,
          domain: input.domain,
          description: input.description,
          sector: input.sector,
          location: input.location,
          origin: "agent",
          discoveredByRunId: runId,
        },
        update: {
          // Backfill any fields we now know but didn't before.
          domain: input.domain ?? undefined,
          description: input.description ?? undefined,
          sector: input.sector ?? undefined,
          location: input.location ?? undefined,
        },
      });

      if (!existing) counters.companiesFound++;

      // Avoid duplicate rounds on re-runs: dedupe by (company, source).
      const dupRound = input.sourceUrl
        ? await prisma.fundingRound.findFirst({
            where: { companyId: company.id, sourceUrl: input.sourceUrl },
          })
        : null;

      if (!dupRound) {
        await prisma.fundingRound.create({
          data: {
            companyId: company.id,
            roundType: input.roundType,
            amountUsd: input.amountUsd,
            currency: input.currency ?? "USD",
            announcedOn: input.announcedOn
              ? new Date(input.announcedOn)
              : undefined,
            leadInvestor: input.leadInvestor,
            investors: input.investors
              ? JSON.stringify(input.investors)
              : undefined,
            sourceUrl: input.sourceUrl,
            sourceTitle: input.sourceTitle,
            summary: input.summary,
          },
        });
        counters.roundsFound++;
      }

      return {
        content:
          `Saved ${input.name}` +
          (input.roundType ? ` (${input.roundType})` : "") +
          (existing ? " — updated existing record." : " — new lead added.") +
          (dupRound ? " Round already on file." : ""),
      };
    },
  );

  return [webSearchTool, recordCompanyTool];
}
