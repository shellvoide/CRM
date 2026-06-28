import { formatDistanceToNow } from "date-fns";
import { Bot, Search, FileCheck2, Cpu } from "lucide-react";
import { getRuns } from "@/lib/queries";
import { PageHeader } from "@/components/PageHeader";
import { AgentLauncher } from "@/components/AgentLauncher";
import { safeJson } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface LogEvent {
  t: number;
  kind: string;
  label: string;
}

export default async function AgentsPage() {
  const runs = await getRuns(30);

  return (
    <div className="animate-fade-up space-y-6">
      <PageHeader
        command="scout agents --runs"
        title="Background scouts"
        subtitle="Each run dispatches an agent that searches the web for fresh raises and files them as leads — through the Pi SDK behind one adapter interface."
        action={<AgentLauncher />}
      />

      {/* How it works */}
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          {
            icon: Search,
            title: "1 · search",
            body: "The agent issues news-style web searches (Tavily/Serper) across stages, sectors and regions.",
          },
          {
            icon: FileCheck2,
            title: "2 · verify & record",
            body: "It reads results, confirms each raise against a source URL, and files structured leads via a tool call.",
          },
          {
            icon: Cpu,
            title: "3 · adapter",
            body: "All model traffic runs through one IAgentSdk adapter over the Pi SDK — swap providers without touching the loop.",
          },
        ].map((c) => (
          <div key={c.title} className="card p-4">
            <c.icon className="mb-2 h-4 w-4 text-muted" />
            <div className="mb-1 font-mono text-xs text-fg">{c.title}</div>
            <p className="text-xs text-muted">{c.body}</p>
          </div>
        ))}
      </div>

      {/* Run history */}
      <section>
        <h2 className="mb-3 font-mono text-sm text-fg">run history</h2>
        <div className="space-y-2">
          {runs.map((run) => {
            const params = safeJson<Record<string, unknown>>(run.params, {});
            const log = safeJson<LogEvent[]>(run.log, []);
            return (
              <details key={run.id} className="card">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
                  <Bot className="h-4 w-4 shrink-0 text-muted" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 font-mono text-sm">
                      <span className="text-fg">{run.agentType}</span>
                      <span className="text-xs text-muted">
                        {run.status.toLowerCase()}
                      </span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-muted">
                      {[
                        params.sector && `sector=${params.sector}`,
                        params.region && `region=${params.region}`,
                        params.lookbackDays && `lookback=${params.lookbackDays}d`,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "no filters"}
                      {" · "}
                      {formatDistanceToNow(run.startedAt, { addSuffix: true })}
                    </div>
                  </div>
                  <div className="hidden shrink-0 gap-4 font-mono text-xs text-muted sm:flex">
                    <span>
                      <span className="text-fg">{run.companiesFound}</span> leads
                    </span>
                    <span>
                      <span className="text-fg">{run.toolCalls}</span> calls
                    </span>
                    {run.durationMs != null && (
                      <span>{(run.durationMs / 1000).toFixed(0)}s</span>
                    )}
                  </div>
                </summary>

                <div className="px-4 pb-4">
                  {run.summary && (
                    <p className="mb-3 text-sm text-fg">{run.summary}</p>
                  )}
                  {run.error && (
                    <p className="mb-3 rounded-md bg-surface-2 p-2 font-mono text-[11px] text-danger">
                      {run.error}
                    </p>
                  )}
                  <div className="max-h-72 overflow-y-auto rounded-md bg-surface-2 p-3 font-mono text-[11px] leading-relaxed">
                    {log.length === 0 && (
                      <span className="text-muted">no transcript recorded.</span>
                    )}
                    {log.map((e, i) => (
                      <div key={i} className="flex gap-2">
                        <span className="text-muted">
                          {(e.t / 1000).toFixed(1)}s
                        </span>
                        <span className="text-muted">{e.kind}</span>
                        <span className="text-fg">{e.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </details>
            );
          })}
          {runs.length === 0 && (
            <div className="card p-10 text-center">
              <p className="font-mono text-sm text-muted">No runs yet.</p>
              <p className="mt-1 text-xs text-muted">
                Dispatch your first scout with the button above.
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
