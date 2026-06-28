import { statusMeta } from "@/lib/constants";

/** Status as plain, muted text — no dot, border, or fill. */
export function StatusText({ status }: { status: string }) {
  return (
    <span className="font-mono text-xs text-muted">
      {statusMeta(status).label.toLowerCase()}
    </span>
  );
}

/** Generic muted inline label (sector, headcount, etc.). */
export function MutedText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return <span className="font-mono text-xs text-muted">{children}</span>;
}
