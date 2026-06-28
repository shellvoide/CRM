/**
 * Server-side data access for the pages. Plain Prisma reads, shaped for
 * the dashboard and lists. Imported only from server components / routes.
 */
import { prisma } from "@/lib/db";
import { safeJson } from "@/lib/utils";

/**
 * Demo-data gate. SHOW_DEMO_DATA defaults to "true" — the seeded dummy
 * leads are visible. Set it to "false" to hide everything flagged `demo`
 * so only real, agent-discovered (or manually added) records show.
 */
export function showDemoData(): boolean {
  return (process.env.SHOW_DEMO_DATA ?? "true").toLowerCase() !== "false";
}

/** `where` fragment for Company queries (scalar `demo` field). */
function companyDemoWhere(): Record<string, unknown> {
  return showDemoData() ? {} : { demo: false };
}

/** `where` fragment for queries scoped through a company relation. */
function viaCompanyDemoWhere(): Record<string, unknown> {
  return showDemoData() ? {} : { company: { demo: false } };
}

export interface CompanyFilters {
  status?: string;
  sector?: string;
  search?: string;
  sort?: "recent" | "amount" | "name";
}

/** Most-recent funding round for a company (preserves the round type). */
export function latestRound<
  R extends { announcedOn: Date | null; createdAt: Date },
>(c: { fundingRounds: R[] }): R | undefined {
  return [...c.fundingRounds].sort((a, b) => {
    const at = (a.announcedOn ?? a.createdAt).getTime();
    const bt = (b.announcedOn ?? b.createdAt).getTime();
    return bt - at;
  })[0];
}

export async function listCompanies(filters: CompanyFilters = {}) {
  const where: Record<string, unknown> = { ...companyDemoWhere() };
  if (filters.status) where.status = filters.status;
  if (filters.sector) where.sector = filters.sector;
  if (filters.search) {
    where.OR = [
      { name: { contains: filters.search } },
      { description: { contains: filters.search } },
      { sector: { contains: filters.search } },
      { location: { contains: filters.search } },
    ];
  }

  const companies = await prisma.company.findMany({
    where,
    include: { fundingRounds: true, _count: { select: { notes: true } } },
    orderBy:
      filters.sort === "name"
        ? { name: "asc" }
        : { createdAt: "desc" },
  });

  // Amount sort needs the latest round, done in-memory.
  if (filters.sort === "amount") {
    companies.sort(
      (a, b) =>
        (latestRound(b)?.amountUsd ?? 0) - (latestRound(a)?.amountUsd ?? 0),
    );
  }

  return companies;
}

export async function getCompany(id: string) {
  const company = await prisma.company.findUnique({
    where: { id },
    include: {
      fundingRounds: { orderBy: { announcedOn: "desc" } },
      notes: { orderBy: { createdAt: "desc" } },
      discoveredByRun: true,
    },
  });
  if (!company) return null;
  return {
    ...company,
    fundingRounds: company.fundingRounds.map((r) => ({
      ...r,
      investorList: safeJson<string[]>(r.investors, []),
    })),
  };
}

export async function getDashboardStats() {
  const companyWhere = companyDemoWhere();
  const roundWhere = viaCompanyDemoWhere();
  const runWhere = showDemoData() ? {} : { demo: false };

  const [companies, rounds, runs, byStatusRaw] = await Promise.all([
    prisma.company.count({ where: companyWhere }),
    prisma.fundingRound.findMany({
      where: roundWhere,
      include: { company: true },
      orderBy: { announcedOn: "desc" },
    }),
    prisma.agentRun.findMany({
      where: runWhere,
      orderBy: { startedAt: "desc" },
      take: 5,
    }),
    prisma.company.groupBy({
      by: ["status"],
      where: companyWhere,
      _count: { _all: true },
    }),
  ]);

  const totalRaised = rounds.reduce((sum, r) => sum + (r.amountUsd ?? 0), 0);

  const byStatus: Record<string, number> = {};
  for (const g of byStatusRaw) byStatus[g.status] = g._count._all;

  // Sector breakdown by company count.
  const sectorCounts = await prisma.company.groupBy({
    by: ["sector"],
    where: companyWhere,
    _count: { _all: true },
  });
  const bySector = sectorCounts
    .filter((s) => s.sector)
    .map((s) => ({ sector: s.sector as string, count: s._count._all }))
    .sort((a, b) => b.count - a.count);

  const last7 = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const newThisWeek = rounds.filter(
    (r) => (r.announcedOn ?? r.createdAt).getTime() >= last7,
  ).length;

  return {
    totalCompanies: companies,
    totalRaised,
    totalRounds: rounds.length,
    newThisWeek,
    byStatus,
    bySector,
    recentRounds: rounds.slice(0, 8),
    recentRuns: runs,
  };
}

export async function getRuns(take = 30) {
  return prisma.agentRun.findMany({
    where: showDemoData() ? {} : { demo: false },
    orderBy: { startedAt: "desc" },
    take,
  });
}
