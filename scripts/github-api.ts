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

const escapeFlag = "--allow-escape-sequences";

export function ghApiLog(job: number): string {
  const endpoint = `repos/{owner}/{repo}/actions/jobs/${job}/logs`;
  try {
    return ghApiText(endpoint, { flags: [escapeFlag] });
  } catch (error) {
    if (!String(error).includes(`unknown flag: ${escapeFlag}`)) throw error;
    return ghApiText(endpoint);
  }
}

export function ghApiPages(endpoint: string): unknown[] {
  const pages = ghApiJson(endpoint, { flags: ["--paginate", "--slurp"] });
  if (!Array.isArray(pages)) throw new Error(`gh api ${endpoint} gave no list of pages.`);
  return pages;
}

export function field(value: unknown, key: string): unknown {
  return typeof value === "object" && value !== null ? Reflect.get(value, key) : undefined;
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
