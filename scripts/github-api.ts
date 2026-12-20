import { spawnSync } from "node:child_process";

type GhOptions = { flags?: readonly string[]; timeoutMs?: number };

export function ghApiText(endpoint: string, { flags = [], timeoutMs }: GhOptions = {}): string {
  const run = spawnSync("gh", ["api", ...flags, endpoint], {
    encoding: "utf8",
    maxBuffer: 1 << 28,
    timeout: timeoutMs,
  });
  if (run.error !== undefined || run.status !== 0) {
    throw new Error(`gh api ${endpoint} failed: ${run.error?.message ?? run.stderr.trim()}`);
  }
  return run.stdout;
}

export function ghApiJson(endpoint: string, options: GhOptions = {}): unknown {
  return JSON.parse(ghApiText(endpoint, options));
}

export function ghApiPages(endpoint: string): unknown[] {
  const pages = ghApiJson(endpoint, { flags: ["--paginate", "--slurp"] });
  if (!Array.isArray(pages)) throw new Error(`gh api ${endpoint} gave no list of pages.`);
  return pages;
}

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
}

export function textAt(value: unknown, key: string): string {
  const found = field(value, key);
  if (typeof found !== "string") throw new Error(`GitHub's answer has no text at ${key}.`);
  return found;
}

type Method = "GET" | "POST" | "PUT" | "DELETE";

export type GitHubRest = {
  call: (method: Method, path: string, body?: unknown) => Promise<unknown>;
  pages: (path: string) => Promise<unknown[]>;
  bytes: (path: string) => Promise<Buffer | undefined>;
  graphql: (query: string, variables: Readonly<Record<string, string>>) => Promise<unknown>;
};

const nextPage = /<([^>]+)>;\s*rel="next"/;

export function githubRest({
  api = "https://api.github.com",
  token,
  repository,
}: {
  api?: string | undefined;
  token: string;
  repository: string;
}): GitHubRest {
  const cache = new Map<string, { etag: string; body: unknown }>();
  const headers = (accept: string) => ({
    authorization: `Bearer ${token}`,
    accept,
    "x-github-api-version": "2022-11-28",
  });
  const urlOf = (path: string) =>
    path === "" ? `${api}/repos/${repository}` : `${api}/repos/${repository}/${path}`;

  async function send(
    method: Method,
    url: string,
    body?: unknown,
  ): Promise<{ body: unknown; next: string | undefined }> {
    const cached = method === "GET" ? cache.get(url) : undefined;
    const response = await fetch(url, {
      method,
      headers: {
        ...headers("application/vnd.github+json"),
        ...(cached === undefined ? {} : { "if-none-match": cached.etag }),
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const next = nextPage.exec(response.headers.get("link") ?? "")?.[1];
    if (response.status === 304 && cached !== undefined) return { body: cached.body, next };
    if (!response.ok) throw new Error(`${method} ${url} answered ${response.status}`);
    const answer: unknown = response.status === 204 ? undefined : await response.json();
    const etag = response.headers.get("etag");
    if (method === "GET" && etag !== null) cache.set(url, { etag, body: answer });
    return { body: answer, next };
  }

  return {
    call: async (method, path, body) => (await send(method, urlOf(path), body)).body,
    pages: async (path) => {
      const pages: unknown[] = [];
      for (let url: string | undefined = urlOf(path); url !== undefined;) {
        const page = await send("GET", url);
        pages.push(page.body);
        url = page.next;
      }
      return pages;
    },
    bytes: async (path) => {
      const url = urlOf(path);
      const response = await fetch(url, { headers: headers("application/vnd.github.raw+json") });
      if (response.status === 404) return undefined;
      if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    },
    graphql: async (query, variables) => {
      const answer = (await send("POST", `${api}/graphql`, { query, variables })).body;
      const errors = field(answer, "errors");
      if (Array.isArray(errors) && errors.length > 0) {
        throw new Error(
          `GraphQL refused: ${errors.map((error) => String(field(error, "message"))).join("; ")}`,
        );
      }
      return answer;
    },
  };
}
