import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { MapPin, MessageSquare } from "lucide-react";
import { StatusText } from "./Badge";
import { StarButton } from "./StarButton";
import { formatMoney } from "@/lib/utils";

interface RoundLike {
  roundType: string | null;
  amountUsd: number | null;
  announcedOn: Date | null;
  createdAt: Date;
}

export interface CompanyRowData {
  id: string;
  name: string;
  description: string | null;
  sector: string | null;
  location: string | null;
  status: string;
  priority: string;
  starred: boolean;
  fundingRounds: RoundLike[];
  _count?: { notes: number };
}

function latest(rounds: RoundLike[]): RoundLike | undefined {
  return [...rounds].sort((a, b) => {
    const at = (a.announcedOn ?? a.createdAt).getTime();
    const bt = (b.announcedOn ?? b.createdAt).getTime();
    return bt - at;
  })[0];
}

export function CompanyRow({ company }: { company: CompanyRowData }) {
  const round = latest(company.fundingRounds);
  const when = round?.announcedOn ?? round?.createdAt;

  return (
    <Link
      href={`/companies/${company.id}`}
      className="card card-hover flex items-center gap-4 px-4 py-3"
    >
      <StarButton companyId={company.id} starred={company.starred} />
      <div className="grid h-9 w-9 shrink-0 place-items-center rounded-md bg-surface-2 font-mono text-sm text-muted">
        {company.name.charAt(0).toUpperCase()}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-medium text-fg">{company.name}</span>
          {company.sector && (
            <span className="font-mono text-xs text-muted">· {company.sector}</span>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-3 truncate text-xs text-muted">
          {company.location && (
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {company.location}
            </span>
          )}
          {company.description && (
            <span className="truncate">{company.description}</span>
          )}
        </div>
      </div>

      <div className="hidden shrink-0 text-right sm:block">
        <div className="font-mono text-sm text-fg">{formatMoney(round?.amountUsd)}</div>
        <div className="text-[11px] text-muted">
          {round?.roundType ?? "—"}
          {when && ` · ${formatDistanceToNow(when, { addSuffix: true })}`}
        </div>
      </div>

      <div className="hidden w-24 shrink-0 items-center justify-end gap-3 md:flex">
        {company._count && company._count.notes > 0 && (
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted">
            <MessageSquare className="h-3 w-3" />
            {company._count.notes}
          </span>
        )}
        <StatusText status={company.status} />
      </div>
    </Link>
  );
}
