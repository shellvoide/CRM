"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Building2, Bot, Radar } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "dashboard", icon: LayoutDashboard },
  { href: "/companies", label: "companies", icon: Building2 },
  { href: "/agents", label: "agents", icon: Bot },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col bg-surface px-3 py-6 md:flex">
      <Link href="/" className="mb-8 flex items-center gap-2.5 px-2">
        <Radar className="h-5 w-5 text-accent" />
        <span className="font-mono text-sm">
          <span className="text-fg">funding</span>
          <span className="text-muted">CRM</span>
        </span>
      </Link>

      <nav className="flex flex-col gap-1">
        {NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 font-mono text-sm transition-colors",
                active
                  ? "bg-surface-2 text-fg"
                  : "text-muted hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-md bg-surface-2 p-3 font-mono text-[11px] leading-relaxed text-muted">
        background scouts idle — run one from any page to pull fresh raises.
      </div>
    </aside>
  );
}
