"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { STATUSES, SECTORS } from "@/lib/constants";

export function FilterBar() {
  const router = useRouter();
  const params = useSearchParams();

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.push(`/companies?${next.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative min-w-[180px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
        <input
          defaultValue={params.get("search") ?? ""}
          placeholder="search leads…"
          onKeyDown={(e) => {
            if (e.key === "Enter") setParam("search", e.currentTarget.value);
          }}
          className="input pl-9"
        />
      </div>

      <select
        value={params.get("status") ?? ""}
        onChange={(e) => setParam("status", e.target.value)}
        className="input w-auto"
      >
        <option value="">all status</option>
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>

      <select
        value={params.get("sector") ?? ""}
        onChange={(e) => setParam("sector", e.target.value)}
        className="input w-auto"
      >
        <option value="">all sectors</option>
        {SECTORS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <select
        value={params.get("sort") ?? "recent"}
        onChange={(e) => setParam("sort", e.target.value)}
        className="input w-auto"
      >
        <option value="recent">newest</option>
        <option value="amount">biggest raise</option>
        <option value="name">A–Z</option>
      </select>
    </div>
  );
}
