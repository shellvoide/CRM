/**
 * Seed the CRM with realistic (fictional) funding leads plus one
 * completed agent run, so the dashboard is alive before any live
 * agent run. Idempotent: upserts by dedupeKey.
 */
import { PrismaClient } from "@prisma/client";
import { dedupeKey } from "../lib/utils";

const prisma = new PrismaClient();

const DAY = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (n: number) => new Date(now - n * DAY);

interface Seed {
  name: string;
  domain: string;
  description: string;
  sector: string;
  location: string;
  employees?: string;
  status: string;
  priority: string;
  assignee?: string;
  starred?: boolean;
  round: {
    roundType: string;
    amountUsd: number;
    announcedDaysAgo: number;
    leadInvestor: string;
    investors: string[];
    sourceTitle: string;
    sourceUrl: string;
    summary: string;
  };
  notes?: string[];
}

const SEEDS: Seed[] = [
  {
    name: "Nimbus Labs",
    domain: "nimbuslabs.ai",
    description: "Agentic infrastructure for autonomous data pipelines.",
    sector: "AI",
    location: "San Francisco, CA",
    employees: "11-50",
    status: "CONTACTED",
    priority: "HIGH",
    assignee: "you",
    starred: true,
    round: {
      roundType: "Series A",
      amountUsd: 24_000_000,
      announcedDaysAgo: 6,
      leadInvestor: "Lightspeed",
      investors: ["Lightspeed", "Conviction", "South Park Commons"],
      sourceTitle: "Nimbus Labs raises $24M Series A to automate data pipelines",
      sourceUrl: "https://example.com/news/nimbus-labs-series-a",
      summary: "Series A led by Lightspeed to scale its agent platform.",
    },
    notes: [
      "Intro'd via warm contact at Lightspeed. CTO open to a pilot in Q3.",
      "Sent deck — they care about SOC2 and on-prem options.",
    ],
  },
  {
    name: "Vault7 Security",
    domain: "vault7.io",
    description: "Continuous offensive security testing as a service.",
    sector: "Cybersecurity",
    location: "Austin, TX",
    employees: "11-50",
    status: "QUALIFIED",
    priority: "HIGH",
    assignee: "you",
    round: {
      roundType: "Seed",
      amountUsd: 8_500_000,
      announcedDaysAgo: 12,
      leadInvestor: "a16z",
      investors: ["a16z", "Y Combinator"],
      sourceTitle: "Vault7 lands $8.5M seed for autonomous pentesting",
      sourceUrl: "https://example.com/news/vault7-seed",
      summary: "Seed round to expand its autonomous pentest engine.",
    },
    notes: ["Strong ICP fit. Budget holder is the new VP Eng."],
  },
  {
    name: "Ledgerwise",
    domain: "ledgerwise.com",
    description: "Real-time treasury and cash-flow automation for SMBs.",
    sector: "Fintech",
    location: "New York, NY",
    employees: "51-200",
    status: "REVIEWING",
    priority: "MEDIUM",
    round: {
      roundType: "Series B",
      amountUsd: 55_000_000,
      announcedDaysAgo: 3,
      leadInvestor: "Ribbit Capital",
      investors: ["Ribbit Capital", "Index Ventures"],
      sourceTitle: "Ledgerwise raises $55M Series B to expand treasury automation",
      sourceUrl: "https://example.com/news/ledgerwise-series-b",
      summary: "Series B to push into mid-market treasury automation.",
    },
  },
  {
    name: "Helix Bio",
    domain: "helixbio.com",
    description: "AI-driven protein design for novel therapeutics.",
    sector: "Biotech",
    location: "Boston, MA",
    employees: "51-200",
    status: "NEW",
    priority: "MEDIUM",
    round: {
      roundType: "Series A",
      amountUsd: 40_000_000,
      announcedDaysAgo: 9,
      leadInvestor: "ARCH Venture Partners",
      investors: ["ARCH Venture Partners", "Lux Capital"],
      sourceTitle: "Helix Bio closes $40M Series A for AI protein design",
      sourceUrl: "https://example.com/news/helix-bio-series-a",
      summary: "Series A to advance its protein-design platform to the clinic.",
    },
  },
  {
    name: "Gridline Energy",
    domain: "gridline.energy",
    description: "Software for orchestrating distributed battery storage.",
    sector: "Climate",
    location: "Denver, CO",
    employees: "11-50",
    status: "NEW",
    priority: "LOW",
    round: {
      roundType: "Seed",
      amountUsd: 6_000_000,
      announcedDaysAgo: 1,
      leadInvestor: "Lowercarbon Capital",
      investors: ["Lowercarbon Capital"],
      sourceTitle: "Gridline raises $6M to orchestrate grid-edge batteries",
      sourceUrl: "https://example.com/news/gridline-seed",
      summary: "Seed round for its virtual power plant software.",
    },
  },
  {
    name: "Cortex Robotics",
    domain: "cortexrobotics.ai",
    description: "Foundation models for warehouse manipulation robots.",
    sector: "Robotics",
    location: "Pittsburgh, PA",
    employees: "11-50",
    status: "REVIEWING",
    priority: "HIGH",
    starred: true,
    round: {
      roundType: "Series A",
      amountUsd: 31_000_000,
      announcedDaysAgo: 15,
      leadInvestor: "Sequoia",
      investors: ["Sequoia", "Khosla Ventures"],
      sourceTitle: "Cortex Robotics raises $31M to bring foundation models to warehouses",
      sourceUrl: "https://example.com/news/cortex-series-a",
      summary: "Series A to commercialize its manipulation foundation model.",
    },
  },
  {
    name: "Patchwork Health",
    domain: "patchworkhealth.com",
    description: "Workforce scheduling for hospital systems.",
    sector: "Healthtech",
    location: "Chicago, IL",
    employees: "51-200",
    status: "CONTACTED",
    priority: "MEDIUM",
    assignee: "alex",
    round: {
      roundType: "Series B",
      amountUsd: 28_000_000,
      announcedDaysAgo: 20,
      leadInvestor: "General Catalyst",
      investors: ["General Catalyst", "F-Prime"],
      sourceTitle: "Patchwork Health raises $28M to fix hospital staffing",
      sourceUrl: "https://example.com/news/patchwork-series-b",
      summary: "Series B to expand its clinician scheduling platform.",
    },
  },
  {
    name: "Forge Devtools",
    domain: "forge.dev",
    description: "AI code review and CI optimization for platform teams.",
    sector: "Devtools",
    location: "Remote",
    employees: "1-10",
    status: "NEW",
    priority: "MEDIUM",
    round: {
      roundType: "Seed",
      amountUsd: 4_200_000,
      announcedDaysAgo: 2,
      leadInvestor: "Boldstart Ventures",
      investors: ["Boldstart Ventures", "Uncork Capital"],
      sourceTitle: "Forge raises $4.2M seed for AI-native CI",
      sourceUrl: "https://example.com/news/forge-seed",
      summary: "Seed round for its AI code-review and CI tooling.",
    },
  },
  {
    name: "Northstar Logistics",
    domain: "northstar.io",
    description: "Predictive freight routing for mid-market shippers.",
    sector: "SaaS",
    location: "Seattle, WA",
    employees: "51-200",
    status: "WON",
    priority: "HIGH",
    assignee: "you",
    round: {
      roundType: "Series C",
      amountUsd: 80_000_000,
      announcedDaysAgo: 34,
      leadInvestor: "Insight Partners",
      investors: ["Insight Partners", "Bessemer"],
      sourceTitle: "Northstar Logistics raises $80M Series C",
      sourceUrl: "https://example.com/news/northstar-series-c",
      summary: "Series C to expand predictive freight routing.",
    },
    notes: ["Closed! Annual contract signed. Expansion likely next quarter."],
  },
  {
    name: "Aperture Vision",
    domain: "aperture.ai",
    description: "Computer vision for autonomous retail checkout.",
    sector: "AI",
    location: "London, UK",
    employees: "11-50",
    status: "ARCHIVED",
    priority: "LOW",
    round: {
      roundType: "Pre-seed",
      amountUsd: 1_800_000,
      announcedDaysAgo: 48,
      leadInvestor: "Seedcamp",
      investors: ["Seedcamp"],
      sourceTitle: "Aperture Vision raises £1.4M pre-seed",
      sourceUrl: "https://example.com/news/aperture-pre-seed",
      summary: "Pre-seed for autonomous checkout vision.",
    },
    notes: ["Too early for us right now — revisit after their Seed."],
  },
];

async function main() {
  console.log("Seeding FundingCRM…");

  // Dev convenience: clear transient run logs so the demo run is the only
  // one on a fresh seed (keeps SHOW_DEMO_DATA filtering predictable).
  await prisma.agentRun.deleteMany({});

  // A sample completed agent run we attribute discoveries to.
  const run = await prisma.agentRun.create({
    data: {
      agentType: "funding-scout",
      status: "SUCCESS",
      demo: true,
      model: "claude-sonnet-4-6",
      params: JSON.stringify({ lookbackDays: 30, limit: 8 }),
      startedAt: daysAgo(0),
      finishedAt: new Date(now - 0.5 * DAY + 42_000),
      durationMs: 42_000,
      companiesFound: SEEDS.length,
      roundsFound: SEEDS.length,
      toolCalls: 19,
      summary:
        "Surfaced 10 recently funded companies across AI, fintech, climate and robotics. " +
        "AI and infra-tooling raises dominated the last 30 days; several seed rounds under $10M.",
      log: JSON.stringify([
        { t: 0, kind: "start", label: "model claude-sonnet-4-6 engaged" },
        { t: 1200, kind: "tool_call", label: "web_search(Series A AI funding June 2026)" },
        { t: 4300, kind: "tool_call", label: "record_company(Nimbus Labs)" },
        { t: 9100, kind: "tool_call", label: "web_search(seed cybersecurity startup raises)" },
        { t: 41800, kind: "done", label: "stopped: end_turn (9 steps)" },
      ]),
    },
  });

  for (const s of SEEDS) {
    const key = dedupeKey(s.name);
    const company = await prisma.company.upsert({
      where: { dedupeKey: key },
      // Re-running the seed re-flags existing rows as demo and relinks them
      // to the fresh demo run (the demo columns may have been added later).
      update: { demo: true, discoveredByRunId: run.id },
      create: {
        dedupeKey: key,
        name: s.name,
        domain: s.domain,
        description: s.description,
        sector: s.sector,
        location: s.location,
        employees: s.employees,
        status: s.status,
        priority: s.priority,
        assignee: s.assignee,
        starred: s.starred ?? false,
        origin: "agent",
        demo: true,
        discoveredByRunId: run.id,
        createdAt: daysAgo(s.round.announcedDaysAgo),
        fundingRounds: {
          create: {
            roundType: s.round.roundType,
            amountUsd: s.round.amountUsd,
            currency: "USD",
            announcedOn: daysAgo(s.round.announcedDaysAgo),
            leadInvestor: s.round.leadInvestor,
            investors: JSON.stringify(s.round.investors),
            sourceTitle: s.round.sourceTitle,
            sourceUrl: s.round.sourceUrl,
            summary: s.round.summary,
          },
        },
        notes: s.notes
          ? {
              create: s.notes.map((body, i) => ({
                body,
                author: "you",
                createdAt: daysAgo(s.round.announcedDaysAgo - i - 1),
              })),
            }
          : undefined,
      },
    });
    console.log(`  • ${company.name}`);
  }

  console.log(`Done. Seeded ${SEEDS.length} companies.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
