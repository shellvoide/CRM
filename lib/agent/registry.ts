/**
 * SDK selection. Pi is the only LLM SDK; it's multi-provider internally
 * (Claude API key, Claude OAuth token, GPT, or custom endpoints — all
 * resolved from env inside the adapter). Kept as a tiny indirection so a
 * future second SDK is a one-line add.
 */
import { piAgentSdk } from "./pi";
import type { IAgentSdk } from "./types";

export function getAgentSdk(): IAgentSdk {
  return piAgentSdk;
}

/** The model the funding agent runs on (must be a Pi catalog model id). */
export function getAgentModel(): string {
  return process.env.AGENT_MODEL || "claude-sonnet-4-6";
}
