import { statusMeta, priorityMeta } from "@/lib/constants";

export function StatusBadge({ status }: { status: string }) {
  const m = statusMeta(status);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px]"
      style={{
        color: m.color,
        borderColor: `${m.color}55`,
        backgroundColor: `${m.color}14`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: m.color }}
      />
      {m.label}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const m = priorityMeta(priority);
  return (
    <span
      className="inline-flex items-center rounded px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide"
      style={{ color: m.color, backgroundColor: `${m.color}14` }}
    >
      {m.label}
    </span>
  );
}

export function SectorTag({ sector }: { sector?: string | null }) {
  if (!sector) return null;
  return (
    <span className="rounded border px-1.5 py-0.5 font-mono text-[10px] text-muted">
      {sector}
    </span>
  );
}
