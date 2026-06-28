/**
 * Web search client for the agent's `web_search` tool.
 *
 * Two providers, chosen by SEARCH_PROVIDER:
 *   • tavily (https://tavily.com)  — news-aware, recommended
 *   • serper (https://serper.dev)  — Google SERP
 *
 * Both normalize to the same SearchResult shape so the tool layer and
 * the model see one stable contract.
 */

export interface SearchResult {
  title: string;
  url: string;
  content: string;
  publishedDate?: string;
}

export interface SearchOptions {
  /** Max results to return. */
  maxResults?: number;
  /** Restrict to the last N days (news recency). */
  days?: number;
}

export class SearchConfigError extends Error {}

export async function webSearch(
  query: string,
  opts: SearchOptions = {},
): Promise<SearchResult[]> {
  const provider = (process.env.SEARCH_PROVIDER || "tavily").toLowerCase();
  const maxResults = opts.maxResults ?? 8;

  if (provider === "serper") return searchSerper(query, maxResults);
  return searchTavily(query, maxResults, opts.days);
}

async function searchTavily(
  query: string,
  maxResults: number,
  days?: number,
): Promise<SearchResult[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    throw new SearchConfigError(
      "TAVILY_API_KEY is not set. Add it to .env (or switch SEARCH_PROVIDER to serper).",
    );
  }

  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      topic: "news",
      search_depth: "advanced",
      max_results: maxResults,
      include_answer: false,
      ...(days ? { days } : {}),
    }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Tavily search failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    results?: Array<{
      title?: string;
      url?: string;
      content?: string;
      published_date?: string;
    }>;
  };

  return (data.results ?? []).map((r) => ({
    title: r.title ?? "(untitled)",
    url: r.url ?? "",
    content: r.content ?? "",
    publishedDate: r.published_date,
  }));
}

async function searchSerper(
  query: string,
  maxResults: number,
): Promise<SearchResult[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) {
    throw new SearchConfigError(
      "SERPER_API_KEY is not set. Add it to .env (or switch SEARCH_PROVIDER to tavily).",
    );
  }

  const res = await fetch("https://google.serper.dev/news", {
    method: "POST",
    headers: { "X-API-KEY": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({ q: query, num: maxResults }),
  });

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Serper search failed (${res.status}): ${body.slice(0, 200)}`);
  }

  const data = (await res.json()) as {
    news?: Array<{ title?: string; link?: string; snippet?: string; date?: string }>;
  };

  return (data.news ?? []).map((r) => ({
    title: r.title ?? "(untitled)",
    url: r.link ?? "",
    content: r.snippet ?? "",
    publishedDate: r.date,
  }));
}
