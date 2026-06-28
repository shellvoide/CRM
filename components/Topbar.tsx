"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AgentLauncher } from "./AgentLauncher";
import { cn } from "@/lib/utils";

const MOBILE_NAV = [
  { href: "/", label: "dash" },
  { href: "/companies", label: "leads" },
  { href: "/agents", label: "agents" },
];

function commandFor(pathname: string): string {
  if (pathname === "/") return "scout --dashboard";
  if (pathname.startsWith("/companies/")) return "scout lead --show";
  if (pathname.startsWith("/companies")) return "scout leads --list";
  if (pathname.startsWith("/agents")) return "scout agents --runs";
  return "scout";
}

export function Topbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 flex items-center gap-3 border-b bg-bg/80 px-5 py-3 backdrop-blur-md sm:px-8">
      <div className="flex min-w-0 items-center gap-2 font-mono text-xs sm:text-sm">
        <span className="text-muted">funding@crm</span>
        <span className="text-muted">:</span>
        <span className="text-cyan">~</span>
        <span className="text-accent">$</span>
        <span className="truncate text-fg/90">{commandFor(pathname)}</span>
        <span className="cursor hidden sm:inline" />
      </div>

      <div className="ml-auto flex items-center gap-2">
        <nav className="flex items-center gap-1 md:hidden">
          {MOBILE_NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-2 py-1 font-mono text-xs",
                  active ? "bg-accent-dim text-accent" : "text-muted",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <AgentLauncher />
      </div>
    </header>
  );
}
