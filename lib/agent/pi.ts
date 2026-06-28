/**
 * Pi adapter for IAgentSdk — the only LLM SDK this project uses.
 *
 * Wraps `@earendil-works/pi-coding-agent` (the Pi SDK, same one klue
 * uses) behind our small `IAgentSdk` interface. Pi owns the agentic
 * tool-use loop internally; we drive it with `session.prompt()` and
 * translate Pi's event stream into our normalized `AgentEvent` shape so
 * the runner (lib/agent/fundingAgent.ts) never sees Pi specifics.
 *
 * Pi is multi-provider: the same code talks to Claude, GPT, or any
 * custom Anthropic/OpenAI-protocol endpoint. The provider is resolved
 * from env (ANTHROPIC_API_KEY → Claude, CLAUDE_CODE_OAUTH_TOKEN → Claude
 * via OAuth, OPENAI_API_KEY → GPT, the *_BASE_URL pairs → custom
 * endpoints). The Anthropic credential is just that — we no longer depend
 * on `@anthropic-ai/sdk` directly.
 */
import { setMaxListeners } from "node:events";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { zodToJsonSchema } from "zod-to-json-schema";
import {
  createAgentSession,
  defineTool,
  AuthStorage,
  ModelRegistry,
  SessionManager,
  DefaultResourceLoader,
  type AgentSession,
} from "@earendil-works/pi-coding-agent";
import type { AgentEvent, AgentRunOptions, AgentTool, IAgentSdk } from "./types";

/* ── Provider resolution from env ─────────────────────────────── */

type ResolvedProvider =
  | { kind: "anthropic"; apiKey: string }
  | { kind: "oauth"; token: string }
  | { kind: "openai"; apiKey: string }
  | { kind: "custom-anthropic"; baseUrl: string; authToken: string }
  | { kind: "custom-openai"; baseUrl: string; authToken: string };

function resolveProvider(
  env: Record<string, string | undefined>,
): ResolvedProvider | { error: string } {
  if (env.ANTHROPIC_BASE_URL && env.ANTHROPIC_AUTH_TOKEN) {
    return {
      kind: "custom-anthropic",
      baseUrl: env.ANTHROPIC_BASE_URL,
      authToken: env.ANTHROPIC_AUTH_TOKEN,
    };
  }
  if (env.OPENAI_BASE_URL && env.OPENAI_API_KEY) {
    return {
      kind: "custom-openai",
      baseUrl: env.OPENAI_BASE_URL,
      authToken: env.OPENAI_API_KEY,
    };
  }
  // Explicit API key wins; otherwise fall back to a Claude OAuth token
  // (from `claude setup-token`, prefix `sk-ant-oat`). Pi-ai detects the
  // prefix and switches to Bearer auth + the OAuth beta headers itself.
  if (env.ANTHROPIC_API_KEY) return { kind: "anthropic", apiKey: env.ANTHROPIC_API_KEY };
  const oauthToken = env.CLAUDE_CODE_OAUTH_TOKEN || env.ANTHROPIC_OAUTH_TOKEN;
  if (oauthToken) return { kind: "oauth", token: oauthToken };
  if (env.OPENAI_API_KEY) return { kind: "openai", apiKey: env.OPENAI_API_KEY };
  return {
    error:
      "No LLM credentials found. Set ANTHROPIC_API_KEY or CLAUDE_CODE_OAUTH_TOKEN (Claude) " +
      "or OPENAI_API_KEY (GPT) in .env to run the agent against live data.",
  };
}

/** Minimal model entry pi-ai needs when we register a custom provider. */
function synthesizedModel(modelId: string) {
  return {
    id: modelId,
    name: modelId,
    reasoning: false,
    input: ["text"] as ("text" | "image")[],
    cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    contextWindow: 200_000,
    maxTokens: 16_384,
  };
}

/** Wire credentials + model lookup for the resolved provider. */
function setupProvider(
  provider: ResolvedProvider,
  modelId: string,
  authStorage: ReturnType<typeof AuthStorage.inMemory>,
  modelRegistry: ReturnType<typeof ModelRegistry.inMemory>,
): { providerName: string } {
  switch (provider.kind) {
    case "anthropic":
      authStorage.setRuntimeApiKey("anthropic", provider.apiKey);
      return { providerName: "anthropic" };
    case "oauth":
      // Pi-ai's Anthropic provider detects the `sk-ant-oat` prefix and
      // uses Bearer auth + OAuth/Claude-Code beta headers automatically.
      authStorage.setRuntimeApiKey("anthropic", provider.token);
      return { providerName: "anthropic" };
    case "openai":
      authStorage.setRuntimeApiKey("openai", provider.apiKey);
      return { providerName: "openai" };
    case "custom-anthropic": {
      const providerName = "fundingcrm-custom-anthropic";
      authStorage.setRuntimeApiKey(providerName, provider.authToken);
      modelRegistry.registerProvider(providerName, {
        name: providerName,
        baseUrl: provider.baseUrl,
        apiKey: provider.authToken,
        api: "anthropic-messages",
        models: [synthesizedModel(modelId)],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
      return { providerName };
    }
    case "custom-openai": {
      const providerName = "fundingcrm-custom-openai";
      authStorage.setRuntimeApiKey(providerName, provider.authToken);
      modelRegistry.registerProvider(providerName, {
        name: providerName,
        baseUrl: provider.baseUrl,
        apiKey: provider.authToken,
        api: "openai-completions",
        models: [synthesizedModel(modelId)],
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any);
      return { providerName };
    }
  }
}

/* ── Tool conversion (our AgentTool → pi defineTool) ──────────── */

function toPiTool(t: AgentTool) {
  const jsonSchema = zodToJsonSchema(t.schema, { target: "jsonSchema7" });
  return defineTool({
    name: t.name,
    label: t.name,
    description: t.description,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    parameters: jsonSchema as any,
    execute: async (_toolCallId: string, params: unknown) => {
      const parsed = t.schema.parse(params);
      const result = await t.handler(parsed);
      if (result.isError) throw new Error(result.content || "tool error");
      return {
        content: [{ type: "text", text: result.content }],
        details: {},
      };
    },
  });
}

/** Best-effort extraction of text from a pi tool result payload. */
function resultText(result: unknown): string {
  if (typeof result === "string") return result;
  if (result && typeof result === "object") {
    const content = (result as { content?: unknown }).content;
    if (Array.isArray(content)) {
      return content
        .map((c) =>
          c && typeof c === "object" && "text" in c ? String((c as { text: unknown }).text) : "",
        )
        .filter(Boolean)
        .join("\n");
    }
  }
  return "";
}

/* ── The adapter ──────────────────────────────────────────────── */

export const piAgentSdk: IAgentSdk = {
  id: "pi",

  async *run(opts: AgentRunOptions): AsyncIterable<AgentEvent> {
    const env = opts.env ?? process.env;
    const provider = resolveProvider(env);
    if ("error" in provider) {
      yield { type: "error", error: provider.error };
      return;
    }

    const authStorage = AuthStorage.inMemory();
    const modelRegistry = ModelRegistry.inMemory(authStorage);
    const { providerName } = setupProvider(provider, opts.model, authStorage, modelRegistry);

    const model = modelRegistry.find(providerName, opts.model);
    if (!model) {
      yield {
        type: "error",
        error:
          `Model "${opts.model}" is not registered under provider "${providerName}". ` +
          "For Claude/GPT it must exist in Pi's built-in catalog — pick a catalog model id.",
      };
      return;
    }

    const cwd = process.cwd();
    // Isolated, hermetic session dir per run (no project-file discovery).
    const sessionDir = mkdtempSync(join(tmpdir(), "fundingcrm-pi-"));
    const resourceLoader = new DefaultResourceLoader({
      cwd,
      agentDir: cwd,
      noExtensions: true,
      noSkills: true,
      noPromptTemplates: true,
      noThemes: true,
      noContextFiles: true,
      systemPromptOverride: () => opts.systemPrompt,
    });
    await resourceLoader.reload();

    const sessionManager = SessionManager.create(cwd, sessionDir);
    const customTools = opts.tools.map(toPiTool);

    let session: AgentSession;
    try {
      const created = await createAgentSession({
        model,
        customTools,
        // Disable pi's builtin fs/bash tools but keep our customTools.
        noTools: "builtin",
        authStorage,
        modelRegistry,
        sessionManager,
        resourceLoader,
      });
      session = created.session;
    } catch (err) {
      yield { type: "error", error: err instanceof Error ? err.message : String(err) };
      rmSync(sessionDir, { recursive: true, force: true });
      return;
    }

    // Portable effort → pi ThinkingLevel (low|medium|high map 1:1).
    if (opts.effort) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (session as any).setThinkingLevel(opts.effort);
      } catch {
        /* leave pi default */
      }
    }

    if (opts.signal) setMaxListeners(50, opts.signal);

    yield { type: "start", model: opts.model };

    /* Bridge pi's push-based subscribe() into a pull-based async queue. */
    type Item =
      | { kind: "ev"; ev: AgentEvent }
      | { kind: "done" }
      | { kind: "fail"; error: string };
    const queue: Item[] = [];
    let wake: (() => void) | null = null;
    const push = (item: Item) => {
      queue.push(item);
      if (wake) {
        const w = wake;
        wake = null;
        w();
      }
    };
    const waitNext = () => new Promise<void>((res) => (wake = res));

    const textBuf = new Map<number, string>();
    let finalText = "";
    let steps = 0;
    let toolCalls = 0;
    let upstreamError: string | null = null;

    const unsubscribe = session.subscribe((event: { type: string; [k: string]: unknown }) => {
      try {
        switch (event.type) {
          case "turn_start":
            steps++;
            return;
          case "tool_execution_start":
            toolCalls++;
            push({
              kind: "ev",
              ev: {
                type: "tool_call",
                id: String(event.toolCallId ?? ""),
                name: String(event.toolName ?? ""),
                input: event.args ?? {},
              },
            });
            return;
          case "tool_execution_end":
            push({
              kind: "ev",
              ev: {
                type: "tool_result",
                id: String(event.toolCallId ?? ""),
                name: String(event.toolName ?? ""),
                content: resultText(event.result),
                isError: Boolean(event.isError),
              },
            });
            return;
          case "message_update": {
            const inner = event.assistantMessageEvent as
              | { type: string; contentIndex?: number; delta?: string; content?: string; error?: { errorMessage?: string } }
              | undefined;
            if (!inner) return;
            if (inner.type === "error") {
              upstreamError = inner.error?.errorMessage ?? "upstream model error";
            } else if (inner.type === "text_delta" && typeof inner.delta === "string") {
              const i = inner.contentIndex ?? 0;
              textBuf.set(i, (textBuf.get(i) ?? "") + inner.delta);
            } else if (inner.type === "text_end") {
              const i = inner.contentIndex ?? 0;
              const text =
                typeof inner.content === "string" && inner.content
                  ? inner.content
                  : textBuf.get(i) ?? "";
              textBuf.delete(i);
              if (text) {
                finalText = text;
                push({ kind: "ev", ev: { type: "text", text } });
              }
            }
            return;
          }
          case "turn_end": {
            const m = event.message as { stopReason?: string; errorMessage?: string } | undefined;
            if (!upstreamError && (m?.stopReason === "error" || m?.stopReason === "aborted")) {
              upstreamError = m.errorMessage ?? `agent stopped: ${m.stopReason}`;
            }
            return;
          }
        }
      } catch (e) {
        push({ kind: "fail", error: e instanceof Error ? e.message : String(e) });
      }
    });

    const onAbort = () => {
      try {
        session.abort();
      } catch {
        /* ignore */
      }
    };
    if (opts.signal) {
      if (opts.signal.aborted) onAbort();
      else opts.signal.addEventListener("abort", onAbort, { once: true });
    }

    // Kick off the loop; resolution becomes our terminal 'done'/'error'.
    session.prompt(opts.prompt).then(
      () => {
        if (upstreamError) push({ kind: "fail", error: upstreamError });
        else push({ kind: "done" });
      },
      (err: unknown) => {
        push({
          kind: "fail",
          error: upstreamError ?? (err instanceof Error ? err.message : String(err)),
        });
      },
    );

    try {
      while (true) {
        if (queue.length === 0) await waitNext();
        const item = queue.shift()!;
        if (item.kind === "ev") {
          yield item.ev;
        } else if (item.kind === "done") {
          yield {
            type: "done",
            reason: opts.signal?.aborted ? "aborted" : "end_turn",
            finalText,
            steps,
            toolCalls,
          };
          return;
        } else {
          yield { type: "error", error: item.error };
          return;
        }
      }
    } finally {
      try {
        unsubscribe();
      } catch {
        /* ignore */
      }
      if (opts.signal) opts.signal.removeEventListener("abort", onAbort);
      try {
        session.dispose();
      } catch {
        /* ignore */
      }
      rmSync(sessionDir, { recursive: true, force: true });
    }
  },
};
