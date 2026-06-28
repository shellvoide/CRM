"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { STATUSES, statusMeta } from "@/lib/constants";

/** Inline pipeline-status changer that PATCHes the company. */
export function StatusSelect({
  companyId,
  status,
}: {
  companyId: string;
  status: string;
}) {
  const router = useRouter();
  const [value, setValue] = useState(status);
  const [pending, startTransition] = useTransition();
  const m = statusMeta(value);

  const update = (next: string) => {
    setValue(next);
    fetch(`/api/companies/${companyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    }).then(() => startTransition(() => router.refresh()));
  };

  return (
    <div className="relative inline-flex">
      <select
        value={value}
        onChange={(e) => update(e.target.value)}
        disabled={pending}
        className="appearance-none rounded-full border bg-transparent py-0.5 pl-6 pr-7 font-mono text-[11px] outline-none"
        style={{ color: m.color, borderColor: `${m.color}55`, backgroundColor: `${m.color}14` }}
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value} className="bg-surface text-fg">
            {s.label}
          </option>
        ))}
      </select>
      <span
        className="pointer-events-none absolute left-2.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full"
        style={{ backgroundColor: m.color }}
      />
      <ChevronDown
        className="pointer-events-none absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2"
        style={{ color: m.color }}
      />
    </div>
  );
}
