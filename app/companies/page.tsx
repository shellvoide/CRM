import { Suspense } from "react";
import { listCompanies } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { FilterBar } from "@/components/FilterBar";
import { CompanyRow } from "@/components/CompanyRow";

export const dynamic = "force-dynamic";

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{
    status?: string;
    sector?: string;
    search?: string;
    sort?: string;
  }>;
}) {
  const sp = await searchParams;
  const companies = await listCompanies({
    status: sp.status,
    sector: sp.sector,
    search: sp.search,
    sort: (sp.sort as "recent" | "amount" | "name") ?? "recent",
  });

  return (
    <div className="animate-fade-up space-y-5">
      <PageHeader
        command="scout leads --list"
        title="Leads"
        subtitle="Every company in your pipeline. Filter, triage, and move each through its stage."
      />

      <Suspense fallback={<div className="h-10" />}>
        <FilterBar />
      </Suspense>

      <div className="font-mono text-xs text-muted">
        {companies.length} {companies.length === 1 ? "lead" : "leads"}
      </div>

      <div className="space-y-2">
        {companies.map((c) => (
          <CompanyRow key={c.id} company={c} />
        ))}
        {companies.length === 0 && (
          <div className="card p-10 text-center">
            <p className="font-mono text-sm text-muted">
              No leads match these filters.
            </p>
            <p className="mt-1 text-xs text-muted">
              Run a scout from the top bar to pull in fresh raises.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
