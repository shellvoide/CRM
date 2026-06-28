import Link from "next/link";
import { notFound } from "next/navigation";
import { format, formatDistanceToNow } from "date-fns";
import {
  ArrowLeft,
  MapPin,
  Users,
  Globe,
  ExternalLink,
  Bot,
  CircleDollarSign,
} from "lucide-react";
import { getCompany } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { PriorityBadge, SectorTag } from "@/components/Badge";
import { StatusSelect } from "@/components/StatusSelect";
import { StarButton } from "@/components/StarButton";
import { NoteComposer } from "@/components/NoteComposer";
import { formatMoney } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const company = await getCompany(id);
  if (!company) notFound();

  const totalRaised = company.fundingRounds.reduce(
    (sum, r) => sum + (r.amountUsd ?? 0),
    0,
  );

  return (
    <div className="animate-fade-up space-y-6">
      <Link
        href="/companies"
        className="inline-flex items-center gap-1.5 font-mono text-xs text-muted hover:text-accent"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> back to leads
      </Link>

      {/* Header */}
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md border border-border bg-surface-2 font-mono text-xl text-accent">
              {company.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-mono text-xl font-semibold text-fg glow-text">
                  {company.name}
                </h1>
                <StarButton companyId={company.id} starred={company.starred} />
              </div>
              {company.description && (
                <p className="mt-1 max-w-xl text-sm text-muted">
                  {company.description}
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted">
                <SectorTag sector={company.sector} />
                {company.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> {company.location}
                  </span>
                )}
                {company.employees && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" /> {company.employees}
                  </span>
                )}
                {company.domain && (
                  <a
                    href={`https://${company.domain}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 hover:text-accent"
                  >
                    <Globe className="h-3 w-3" /> {company.domain}
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <StatusSelect companyId={company.id} status={company.status} />
            <PriorityBadge priority={company.priority} />
            {company.assignee && (
              <span className="font-mono text-[11px] text-muted">
                owner: <span className="text-fg">{company.assignee}</span>
              </span>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 border-t pt-4 font-mono text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <CircleDollarSign className="h-3.5 w-3.5 text-accent" />
            total raised{" "}
            <span className="text-accent">{formatMoney(totalRaised)}</span>
          </span>
          <span>
            {company.fundingRounds.length} round
            {company.fundingRounds.length === 1 ? "" : "s"}
          </span>
          {company.discoveredByRun && (
            <span className="inline-flex items-center gap-1.5">
              <Bot className="h-3.5 w-3.5" /> discovered by agent ·{" "}
              {formatDistanceToNow(company.discoveredByRun.startedAt, {
                addSuffix: true,
              })}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Funding timeline */}
        <section className="lg:col-span-3">
          <h2 className="mb-3 font-mono text-sm text-fg">
            <span className="text-accent">›</span> funding history
          </h2>
          <div className="space-y-3">
            {company.fundingRounds.map((r) => (
              <div key={r.id} className="card p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="rounded border border-accent/30 bg-accent-dim px-2 py-0.5 font-mono text-xs text-accent">
                      {r.roundType ?? "Round"}
                    </span>
                    <span className="font-mono text-lg text-fg">
                      {formatMoney(r.amountUsd)}
                    </span>
                  </div>
                  {r.announcedOn && (
                    <span className="font-mono text-xs text-muted">
                      {format(r.announcedOn, "MMM d, yyyy")}
                    </span>
                  )}
                </div>

                {(r.leadInvestor || r.investorList.length > 0) && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.leadInvestor && (
                      <span className="rounded border border-accent/30 px-1.5 py-0.5 font-mono text-[10px] text-accent">
                        ★ {r.leadInvestor}
                      </span>
                    )}
                    {r.investorList
                      .filter((i) => i !== r.leadInvestor)
                      .map((i) => (
                        <span
                          key={i}
                          className="rounded border px-1.5 py-0.5 font-mono text-[10px] text-muted"
                        >
                          {i}
                        </span>
                      ))}
                  </div>
                )}

                {r.summary && (
                  <p className="mt-2 text-sm text-muted">{r.summary}</p>
                )}
                {r.sourceUrl && (
                  <a
                    href={r.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] text-cyan hover:underline"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {r.sourceTitle ?? "source"}
                  </a>
                )}
              </div>
            ))}
            {company.fundingRounds.length === 0 && (
              <p className="card p-6 text-center text-sm text-muted">
                No funding rounds on file.
              </p>
            )}
          </div>
        </section>

        {/* Notes */}
        <section className="lg:col-span-2">
          <h2 className="mb-3 font-mono text-sm text-fg">
            <span className="text-accent">›</span> notes
          </h2>
          <div className="card p-4">
            <NoteComposer companyId={company.id} />
          </div>
          <div className="mt-3 space-y-2">
            {company.notes.map((n) => (
              <div key={n.id} className="card p-3">
                <p className="whitespace-pre-wrap text-sm text-fg/90">
                  {n.body}
                </p>
                <div className="mt-1.5 font-mono text-[10px] text-muted">
                  {n.author} · {formatDistanceToNow(n.createdAt, { addSuffix: true })}
                </div>
              </div>
            ))}
            {company.notes.length === 0 && (
              <p className="px-1 py-3 text-center text-xs text-muted">
                No notes yet.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
