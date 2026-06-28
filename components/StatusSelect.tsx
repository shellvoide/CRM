"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { STATUSES } from "@/lib/constants";

/** Inline pipeline-status changer that PATCHes the company. Flat, no color. */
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
        className="appearance-none rounded-md bg-surface-2 py-1 pl-3 pr-8 font-mono text-xs text-fg outline-none"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value} className="bg-surface text-fg">
            {s.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
    </div>
  );
}
