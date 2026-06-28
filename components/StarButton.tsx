"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export function StarButton({
  companyId,
  starred,
}: {
  companyId: string;
  starred: boolean;
}) {
  const router = useRouter();
  const [on, setOn] = useState(starred);

  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const next = !on;
    setOn(next);
    fetch(`/api/companies/${companyId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ starred: next }),
    }).then(() => router.refresh());
  };

  return (
    <button
      onClick={toggle}
      aria-label={on ? "Unstar" : "Star"}
      className={cn(
        "transition-colors",
        on ? "text-warn" : "text-muted hover:text-warn",
      )}
    >
      <Star className="h-4 w-4" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
