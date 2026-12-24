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
  return textOf(field(value, key), `GitHub's answer at ${key}`);
}

export function numberOf(value: unknown, what: string): number {
  if (typeof value !== "number") throw new Error(`${what} is not a number.`);
  return value;
}

export function textOf(value: unknown, what: string): string {
  if (typeof value !== "string") throw new Error(`${what} is not text.`);
  return value;
}

export type RequiredCheck = { context: string; integrationId: number | undefined };

export function parseRequiredChecks(rules: unknown): RequiredCheck[] {
  if (!Array.isArray(rules)) throw new Error("the rules of the default branch are not a list.");
  return rules
    .filter((rule) => field(rule, "type") === "required_status_checks")
    .flatMap((rule) => {
      const checks = field(field(rule, "parameters"), "required_status_checks");
      if (!Array.isArray(checks)) throw new Error("a required_status_checks rule lists no checks.");
      return checks.map((check) => {
        const integrationId = field(check, "integration_id");
        return {
          context: textOf(field(check, "context"), "a required check's context"),
          integrationId: typeof integrationId === "number" ? integrationId : undefined,
        };
      });
    });
}

export type GitHubRest = {
  get: (path: string) => Promise<unknown>;
  bytes: (path: string) => Promise<Buffer | undefined>;
};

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
  const urlOf = (path: string) => `${api}/repos/${repository}/${path}`;

  return {
    get: async (path) => {
      const url = urlOf(path);
      const cached = cache.get(url);
      const response = await fetch(url, {
        headers: {
          ...headers("application/vnd.github+json"),
          ...(cached === undefined ? {} : { "if-none-match": cached.etag }),
        },
      });
      if (response.status === 304 && cached !== undefined) return cached.body;
      if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
      const body: unknown = await response.json();
      const etag = response.headers.get("etag");
      if (etag !== null) cache.set(url, { etag, body });
      return body;
    },
    bytes: async (path) => {
      const url = urlOf(path);
      const response = await fetch(url, { headers: headers("application/vnd.github.raw+json") });
      if (response.status === 404) return undefined;
      if (!response.ok) throw new Error(`GET ${url} answered ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    },
  };
}
