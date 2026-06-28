import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import {
  Building2,
  DollarSign,
  TrendingUp,
  Bot,
  ArrowUpRight,
  ExternalLink,
} from "lucide-react";
import { getDashboardStats } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { StatCard } from "@/components/StatCard";
import { StatusBadge } from "@/components/Badge";
import { formatMoney } from "@/lib/utils";
import { STATUSES } from "@/lib/constants";

export const dynamic = "force-dynamic";

function runColor(status: string): string {
  if (status === "SUCCESS") return "#4ade80";
  if (status === "ERROR") return "#f87171";
  if (status === "RUNNING") return "#fbbf24";
  return "#6b7a82";
}

export default async function DashboardPage() {
  const s = await getDashboardStats();
  const pipelineTotal = Object.values(s.byStatus).reduce((a, b) => a + b, 0) || 1;

  return (
    <div className="animate-fade-up space-y-7">
      <PageHeader
        command="scout --dashboard"
        title="Deal radar"
        subtitle="Live view of every recently-funded company your background scouts have surfaced, and where each sits in your pipeline."
      />

      {/* Stat row */}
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

      {/* Pipeline bar */}
      <section className="card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-sm text-fg">
            <span className="text-accent">›</span> pipeline
          </h2>
          <Link
            href="/companies"
            className="font-mono text-xs text-muted hover:text-accent"
          >
            view all leads →
          </Link>
        </div>
        <div className="flex h-2.5 w-full overflow-hidden rounded-full border bg-surface-2">
          {STATUSES.map((st) => {
            const count = s.byStatus[st.value] ?? 0;
            if (!count) return null;
            return (
              <div
                key={st.value}
                title={`${st.label}: ${count}`}
                style={{
                  width: `${(count / pipelineTotal) * 100}%`,
                  backgroundColor: st.color,
                }}
              />
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {STATUSES.map((st) => (
            <Link
              key={st.value}
              href={`/companies?status=${st.value}`}
              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted hover:text-fg"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: st.color }}
              />
              {st.label}
              <span className="text-fg">{s.byStatus[st.value] ?? 0}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Recent raises */}
        <section className="card p-4 lg:col-span-2">
          <h2 className="mb-3 font-mono text-sm text-fg">
            <span className="text-accent">›</span> latest raises
          </h2>
          <div className="divide-y divide-border">
            {s.recentRounds.map((r) => (
              <Link
                key={r.id}
                href={`/companies/${r.companyId}`}
                className="group flex items-center gap-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm text-fg group-hover:text-accent">
                      {r.company.name}
                    </span>
                    <StatusBadge status={r.company.status} />
                  </div>
                  <div className="truncate text-xs text-muted">
                    {r.roundType ?? "Round"}
                    {r.leadInvestor && ` · led by ${r.leadInvestor}`}
                    {r.announcedOn &&
                      ` · ${formatDistanceToNow(r.announcedOn, { addSuffix: true })}`}
                  </div>
                </div>
                <div className="shrink-0 font-mono text-sm text-accent">
                  {formatMoney(r.amountUsd)}
                </div>
                {r.sourceUrl && (
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted opacity-0 transition group-hover:opacity-100" />
                )}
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
            <h2 className="mb-3 font-mono text-sm text-fg">
              <span className="text-accent">›</span> by sector
            </h2>
            <div className="space-y-2">
              {s.bySector.slice(0, 6).map((row) => {
                const max = s.bySector[0]?.count || 1;
                return (
                  <Link
                    key={row.sector}
                    href={`/companies?sector=${encodeURIComponent(row.sector)}`}
                    className="group block"
                  >
                    <div className="mb-1 flex justify-between font-mono text-[11px]">
                      <span className="text-muted group-hover:text-fg">
                        {row.sector}
                      </span>
                      <span className="text-fg">{row.count}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div
                        className="h-full rounded-full bg-accent/60"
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
              <h2 className="font-mono text-sm text-fg">
                <span className="text-accent">›</span> recent runs
              </h2>
              <Link
                href="/agents"
                className="font-mono text-xs text-muted hover:text-accent"
              >
                all →
              </Link>
            </div>
            <div className="space-y-2">
              {s.recentRuns.map((run) => (
                <Link
                  key={run.id}
                  href="/agents"
                  className="flex items-center gap-2 font-mono text-[11px]"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: runColor(run.status) }}
                  />
                  <span className="text-muted">
                    {formatDistanceToNow(run.startedAt, { addSuffix: true })}
                  </span>
                  <span className="text-fg">
                    {run.companiesFound} leads
                  </span>
                  <ArrowUpRight className="ml-auto h-3 w-3 text-muted" />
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
