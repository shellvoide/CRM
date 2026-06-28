/**
 * Agent-SDK abstraction — a deliberately small homage to klue's
 * `lib/agents` layer (the "pi adapter" idea), kept to the essentials.
 *
 * The runner (lib/agent/fundingAgent.ts) talks to the LLM ONLY through
 * `IAgentSdk`. The single implementation, `lib/agent/pi.ts`, wraps the
 * Pi SDK (@earendil-works/pi-coding-agent) and translates Pi's native
 * event stream into one normalized `AgentEvent` shape, so the runner
 * never sees Pi specifics. Pi is multi-provider (Claude / GPT / custom
 * endpoints) — the provider is chosen from env inside the adapter.
 */
import { z } from "zod";

/** What a tool handler returns back to the model. */
export interface ToolResult {
  content: string;
  isError?: boolean;
}

/** A tool the agent can call. `schema` is Zod; the adapter converts it
 *  to the provider's JSON-Schema tool format and validates inputs. */
export interface AgentTool<S extends z.ZodTypeAny = z.ZodTypeAny> {
  name: string;
  description: string;
  schema: S;
  handler: (input: z.infer<S>) => Promise<ToolResult>;
}

/** Tool factory — mirrors klue's `tool()` export in spirit. The handler
 *  is authored against the inferred input type, but we return the widened
 *  `AgentTool` so a mixed list of tools is one uniform type (avoids Zod
 *  generic-variance friction at call sites). */
export function tool<S extends z.ZodTypeAny>(
  name: string,
  description: string,
  schema: S,
  handler: (input: z.infer<S>) => Promise<ToolResult>,
): AgentTool {
  return {
    name,
    description,
    schema,
    handler: handler as AgentTool["handler"],
  };
}

/** Normalized stream events — every adapter emits these and nothing else. */
export type AgentEvent =
  | { type: "start"; model: string }
  | { type: "thinking"; text: string }
  | { type: "text"; text: string }
  | { type: "tool_call"; id: string; name: string; input: unknown }
  | { type: "tool_result"; id: string; name: string; content: string; isError?: boolean }
  | {
      type: "done";
      reason: string;
      finalText: string;
      steps: number;
      toolCalls: number;
    }
  | { type: "error"; error: string };

export interface AgentRunOptions {
  model: string;
  systemPrompt: string;
  prompt: string;
  tools: AgentTool[];
  /** Provider credentials + overrides (ANTHROPIC_API_KEY, base URL, ...). */
  env?: Record<string, string | undefined>;
  /** Hard cap on model round-trips before we force a stop. */
  maxSteps?: number;
  /** Reasoning budget hint, portable across adapters. */
  effort?: "low" | "medium" | "high";
  signal?: AbortSignal;
}

export type AgentSdkId = "pi";

export interface IAgentSdk {
  readonly id: AgentSdkId;
  /** Run the agent loop, yielding normalized events as they happen. */
  run(opts: AgentRunOptions): AsyncIterable<AgentEvent>;
}
