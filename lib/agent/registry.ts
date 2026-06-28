/**
 * SDK selection — mirrors klue's `lib/agents/registry.ts`, trimmed down.
 * Resolution order: explicit override → AGENT_SDK env → hardcoded default.
 *
 * Pi is the only SDK; it's multi-provider internally (Claude / GPT /
 * custom endpoints, picked from env). The registry stays so a future
 * second SDK is a one-line add.
 */
import { piAgentSdk } from "./pi";
import type { AgentSdkId, IAgentSdk } from "./types";

const REGISTRY: Partial<Record<AgentSdkId, IAgentSdk>> = {
  pi: piAgentSdk,
};

export function getAgentSdk(override?: string): IAgentSdk {
  const id = (override || process.env.AGENT_SDK || "pi").toLowerCase();
  const sdk = REGISTRY[id as AgentSdkId];
  if (!sdk) {
    const available = Object.keys(REGISTRY).join(", ");
    throw new Error(`Agent SDK "${id}" is not registered. Available: ${available}.`);
  }
  return sdk;
}

/** The model the funding agent runs on (must be a Pi catalog model id). */
export function getAgentModel(): string {
  return process.env.AGENT_MODEL || "claude-sonnet-4-6";
}
