"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Bot,
  Radar,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "dashboard", icon: LayoutDashboard, cmd: "overview" },
  { href: "/companies", label: "companies", icon: Building2, cmd: "leads" },
  { href: "/agents", label: "agents", icon: Bot, cmd: "scouts" },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-surface/40 px-4 py-6 backdrop-blur-sm md:flex">
      <Link href="/" className="group mb-8 flex items-center gap-2.5 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-md border border-accent/40 bg-accent-dim text-accent shadow-glow-sm">
          <Radar className="h-5 w-5" />
        </span>
        <span className="font-mono text-sm leading-tight">
          <span className="text-fg">funding</span>
          <span className="text-accent">CRM</span>
          <span className="block text-[10px] text-muted">deal scout v0.1</span>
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
                "group flex items-center gap-3 rounded-md border border-transparent px-3 py-2 font-mono text-sm transition-colors",
                active
                  ? "border-accent/30 bg-accent-dim text-accent"
                  : "text-muted hover:border-border hover:bg-surface-2 hover:text-fg",
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
              {active && <span className="ml-auto text-accent">›</span>}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto rounded-md border bg-surface-2/60 p-3 font-mono text-[11px] leading-relaxed text-muted">
        <div className="mb-1 text-accent">$ status</div>
        background scouts idle · run one from any page to pull fresh raises.
      </div>
    </aside>
  );
}
