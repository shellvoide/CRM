import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Building2,
  DollarSign,
  TrendingUp,
  Bot,
} from "lucide-react";
import { getDashboardStats } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusText } from "@/components/Badge";
import { formatMoney } from "@/lib/utils";
import { STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const s = await getDashboardStats();

  return (
    <div className="animate-fade-up space-y-7">
      <PageHeader
        command="scout --dashboard"
        title="Deal radar"
        subtitle="Live view of every recently-funded company your background scouts have surfaced, and where each sits in your pipeline."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          icon={Building2}
          label="tracked leads"
          value={s.totalCompanies}
          hint={`${s.byStatus.QUALIFIED ?? 0} qualified · ${s.byStatus.WON ?? 0} won`}
        />
        <StatCard
          icon={DollarSign}
          label="total raised (tracked)"
          value={formatMoney(s.totalRaised)}
          hint={`${s.totalRounds} funding rounds`}
        />
        <StatCard
          icon={TrendingUp}
          label="new this week"
          value={s.newThisWeek}
          hint="rounds announced ≤ 7d"
        />
        <StatCard
          icon={Bot}
          label="agent runs"
          value={s.recentRuns.length}
          hint={
            s.recentRuns[0]
              ? `last: ${s.recentRuns[0].status.toLowerCase()}`
              : "no runs yet"
          }
        />
      </div>

      {/* Pipeline — plain counts, no color */}
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-sm text-fg">pipeline</h2>
          <Link
            href="/companies"
            className="font-mono text-xs text-muted hover:text-fg"
          >
            view all leads →
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {STATUSES.map((st) => (
            <Link
              key={st.value}
              href={`/companies?status=${st.value}`}
              className="rounded-md bg-surface-2 px-3 py-2 transition-colors hover:bg-surface-3"
            >
              <div className="font-mono text-lg text-fg">
                {s.byStatus[st.value] ?? 0}
              </div>
              <div className="font-mono text-[11px] text-muted">{st.label}</div>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent raises */}
        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-mono text-sm text-fg">latest raises</h2>
          <div className="space-y-1">
            {s.recentRounds.map((r) => (
              <Link
                key={r.id}
                href={`/companies/${r.companyId}`}
                className="flex items-center gap-3 rounded-md px-2 py-2 transition-colors hover:bg-surface-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm text-fg">
                      {r.company.name}
                    </span>
                    <StatusText status={r.company.status} />
                  </div>
                  <div className="truncate text-xs text-muted">
                    {r.roundType ?? "Round"}
                    {r.leadInvestor && ` · led by ${r.leadInvestor}`}
                    {r.announcedOn &&
                      ` · ${formatDistanceToNow(r.announcedOn, { addSuffix: true })}`}
                  </div>
                </div>
                <div className="shrink-0 font-mono text-sm text-fg">
                  {formatMoney(r.amountUsd)}
                </div>
              </Link>
            ))}
            {s.recentRounds.length === 0 && (
              <p className="py-6 text-center text-sm text-muted">
                No raises yet — run a scout to populate the radar.
              </p>
            )}
          </div>
        </section>

        {/* Sectors + runs */}
        <div className="space-y-5">
          <section className="card p-4">
            <h2 className="mb-3 font-mono text-sm text-fg">by sector</h2>
            <div className="space-y-2">
              {s.bySector.slice(0, 6).map((row) => {
                const max = s.bySector[0]?.count || 1;
                return (
                  <Link
                    key={row.sector}
                    href={`/companies?sector=${encodeURIComponent(row.sector)}`}
                    className="block"
                  >
                    <div className="mb-1 flex justify-between font-mono text-[11px]">
                      <span className="text-muted">{row.sector}</span>
                      <span className="text-fg">{row.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full bg-surface-3"
                        style={{ width: `${(row.count / max) * 100}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
              {s.bySector.length === 0 && (
                <p className="text-sm text-muted">No sectors yet.</p>
              )}
            </div>
          </section>

          <section className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-mono text-sm text-fg">recent runs</h2>
              <Link
                href="/agents"
                className="font-mono text-xs text-muted hover:text-fg"
              >
                all →
              </Link>
            </div>
            <div className="space-y-1">
              {s.recentRuns.map((run) => (
                <Link
                  key={run.id}
                  href="/agents"
                  className="flex items-center gap-2 rounded-md px-2 py-1.5 font-mono text-[11px] transition-colors hover:bg-surface-2"
                >
                  <span className="text-muted">
                    {formatDistanceToNow(run.startedAt, { addSuffix: true })}
                  </span>
                  <span className="text-fg">{run.companiesFound} leads</span>
                  <span className="ml-auto text-muted">
                    {run.status.toLowerCase()}
                  </span>
                </Link>
              ))}
              {s.recentRuns.length === 0 && (
                <p className="text-sm text-muted">No runs yet.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
