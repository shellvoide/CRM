"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  X,
  Play,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Terminal,
} from "lucide-react";
import { SECTORS } from "@/lib/constants";
import { cn } from "@/lib/utils";

interface RunState {
  status: string;
  companiesFound: number;
  roundsFound: number;
  toolCalls: number;
  summary?: string | null;
  error?: string | null;
  log: Array<{ t: number; kind: string; label: string }>;
}

export function AgentLauncher() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runId, setRunId] = useState<string | null>(null);
  const [run, setRun] = useState<RunState | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const [sector, setSector] = useState("");
  const [region, setRegion] = useState("");
  const [lookbackDays, setLookbackDays] = useState(30);
  const [minAmountM, setMinAmountM] = useState<number | "">("");
  const [limit, setLimit] = useState(8);
  const [notes, setNotes] = useState("");

  // Poll the run while it's active.
  useEffect(() => {
    if (!runId) return;
    const tick = async () => {
      const res = await fetch(`/api/agents/runs/${runId}`, { cache: "no-store" });
      if (!res.ok) return;
      const data: RunState = await res.json();
      setRun(data);
      if (data.status !== "RUNNING") {
        if (pollRef.current) clearInterval(pollRef.current);
        router.refresh(); // pull fresh companies into the page behind the modal
      }
    };
    tick();
    pollRef.current = setInterval(tick, 1800);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [runId, router]);

  const launch = async () => {
    setSubmitting(true);
    setRun(null);
    setRunId(null);
    try {
      const res = await fetch("/api/agents/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sector: sector || undefined,
          region: region || undefined,
          lookbackDays,
          minAmountUsd: minAmountM ? Number(minAmountM) * 1_000_000 : undefined,
          limit,
          notes: notes || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRun({
          status: "ERROR",
          companiesFound: 0,
          roundsFound: 0,
          toolCalls: 0,
          error: data.error ?? "Failed to start run",
          log: [],
        });
      } else {
        setRunId(data.runId);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    if (pollRef.current) clearInterval(pollRef.current);
    setRunId(null);
    setRun(null);
  };

  const running = run?.status === "RUNNING" || (!!runId && !run);
  const finished = run && run.status !== "RUNNING";

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-primary">
        <Bot className="h-4 w-4" />
        Run scout
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:p-8"
          onClick={() => !running && setOpen(false)}
        >
          <div
            className="card mt-6 w-full max-w-lg p-0 shadow-glow animate-fade-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Title bar */}
            <div className="flex items-center justify-between border-b px-5 py-3">
              <div className="flex items-center gap-2 font-mono text-sm">
                <Terminal className="h-4 w-4 text-accent" />
                <span className="text-accent">$</span> scout --discover
              </div>
              <button
                onClick={() => !running && setOpen(false)}
                disabled={running}
                className="text-muted hover:text-fg disabled:opacity-40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body: form before launch, live transcript after */}
            {!runId && !finished ? (
              <div className="space-y-4 p-5">
                <p className="font-mono text-xs text-muted">
                  Dispatch a background agent to find companies that recently
                  raised. It searches the web, verifies sources, and files each
                  as a lead.
                </p>

                <div className="grid grid-cols-2 gap-3">
                  <Field label="sector">
                    <select
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="input"
                    >
                      <option value="">any</option>
                      {SECTORS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="region">
                    <input
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="e.g. Europe"
                      className="input"
                    />
                  </Field>
                  <Field label="lookback (days)">
                    <input
                      type="number"
                      value={lookbackDays}
                      min={1}
                      max={365}
                      onChange={(e) => setLookbackDays(Number(e.target.value))}
                      className="input"
                    />
                  </Field>
                  <Field label="min raise ($M)">
                    <input
                      type="number"
                      value={minAmountM}
                      min={0}
                      placeholder="any"
                      onChange={(e) =>
                        setMinAmountM(
                          e.target.value === "" ? "" : Number(e.target.value),
                        )
                      }
                      className="input"
                    />
                  </Field>
                  <Field label="target leads">
                    <input
                      type="number"
                      value={limit}
                      min={1}
                      max={25}
                      onChange={(e) => setLimit(Number(e.target.value))}
                      className="input"
                    />
                  </Field>
                </div>

                <Field label="notes (optional)">
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    rows={2}
                    placeholder="e.g. focus on infra/devtools selling to enterprises"
                    className="input resize-none"
                  />
                </Field>

                <button
                  onClick={launch}
                  disabled={submitting}
                  className="btn-primary w-full"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                  dispatch agent
                </button>
              </div>
            ) : (
              <RunView run={run} running={running} onReset={reset} onClose={() => setOpen(false)} />
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="font-mono text-[11px] uppercase tracking-wide text-muted">
        {label}
      </span>
      {children}
    </label>
  );
}

function RunView({
  run,
  running,
  onReset,
  onClose,
}: {
  run: RunState | null;
  running: boolean;
  onReset: () => void;
  onClose: () => void;
}) {
  return (
    <div className="p-5">
      <div className="mb-3 flex items-center gap-2 font-mono text-sm">
        {running ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin text-accent" />
            <span className="text-accent">agent running…</span>
          </>
        ) : run?.status === "ERROR" ? (
          <>
            <AlertTriangle className="h-4 w-4 text-danger" />
            <span style={{ color: "var(--danger)" }}>run failed</span>
          </>
        ) : (
          <>
            <CheckCircle2 className="h-4 w-4 text-accent" />
            <span className="text-accent">run complete</span>
          </>
        )}
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2 font-mono text-xs">
        <Stat label="leads" value={run?.companiesFound ?? 0} />
        <Stat label="rounds" value={run?.roundsFound ?? 0} />
        <Stat label="tool calls" value={run?.toolCalls ?? 0} />
      </div>

      {/* Live transcript */}
      <div className="scanlines max-h-52 overflow-y-auto rounded-md border bg-black/40 p-3 font-mono text-[11px] leading-relaxed">
        {(run?.log ?? []).length === 0 && (
          <div className="text-muted">booting agent…</div>
        )}
        {(run?.log ?? []).map((e, i) => (
          <div key={i} className="flex gap-2">
            <span className="text-muted">{(e.t / 1000).toFixed(1)}s</span>
            <span className={cn("shrink-0", kindColor(e.kind))}>
              {kindGlyph(e.kind)}
            </span>
            <span className="text-fg/90">{e.label}</span>
          </div>
        ))}
        {running && <span className="cursor text-accent" />}
      </div>

      {run?.error && (
        <p className="mt-3 rounded-md border border-danger/30 bg-danger/5 p-2 font-mono text-[11px]" style={{ color: "var(--danger)" }}>
          {run.error}
        </p>
      )}
      {run?.summary && !running && (
        <p className="mt-3 rounded-md border bg-surface-2/60 p-3 text-sm text-fg/90">
          {run.summary}
        </p>
      )}

      {!running && (
        <div className="mt-4 flex gap-2">
          <button onClick={onReset} className="btn flex-1">
            run another
          </button>
          <button onClick={onClose} className="btn-primary flex-1">
            view leads
          </button>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border bg-surface-2/60 p-2 text-center">
      <div className="text-lg text-accent">{value}</div>
      <div className="text-[10px] uppercase text-muted">{label}</div>
    </div>
  );
}

function kindColor(kind: string) {
  if (kind === "tool_call") return "text-cyan";
  if (kind === "error") return "text-[color:var(--danger)]";
  if (kind === "done") return "text-accent";
  return "text-muted";
}
function kindGlyph(kind: string) {
  if (kind === "tool_call") return "→";
  if (kind === "tool_result") return "←";
  if (kind === "error") return "✗";
  if (kind === "done") return "✓";
  if (kind === "start") return "▸";
  return "·";
}
