import type { Metadata } from "next";
import "./globals.css";
import { Sidebar } from "@/components/Sidebar";
import { Topbar } from "@/components/Topbar";

export const metadata: Metadata = {
  title: "FundingCRM — agentic deal scout",
  description:
    "A CRM with background agents that surface recently-funded companies and track them through your pipeline.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="relative">
        <div className="relative z-10 flex min-h-screen">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <Topbar />
            <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-7 sm:px-8">
              {children}
            </main>
            <footer className="border-t px-8 py-5 text-center font-mono text-xs text-muted">
              <span className="prompt" />
              FundingCRM · background agents powered by a pi-style adapter ·
              built for deal teams
            </footer>
          </div>
        </div>
      </body>
    </html>
  );
}
