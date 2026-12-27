import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { ghApiJson, ghApiText } from "#/scripts/github-api.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { checkSeconds } from "#/scripts/skill-check-seconds.ts";

export type Seconds = Record<string, Record<string, number>>;

const secondsLine = /check-seconds (\{.*\})/;

export function secondsOfLogs(logs: readonly string[]): Seconds {
  const found: Seconds = {};
  for (const line of logs.flatMap((log) => log.split("\n"))) {
    const json = secondsLine.exec(line)?.[1];
    if (json === undefined) continue;
    const entry: unknown = JSON.parse(json);
    const skill = Reflect.get(entry as object, "skill");
    const key = Reflect.get(entry as object, "key");
    const seconds = Reflect.get(entry as object, "seconds");
    if (typeof skill !== "string" || typeof key !== "string" || typeof seconds !== "number") {
      throw new Error(`Not a check-seconds line: ${line}`);
    }
    (found[skill] ??= {})[key] = seconds;
  }
  return found;
}

export function overlaySeconds(base: Seconds, found: Seconds): Seconds {
  const overlaid = Object.entries(found).map(([skill, seconds]) => [
    skill,
    { ...base[skill], ...seconds },
  ]);
  return { ...base, ...Object.fromEntries(overlaid) };
}

export function renderSeconds(name: string, seconds: Seconds): string {
  const skills = Object.keys(seconds).sort();
  const body = skills
    .map((skill) => {
      const entries = Object.entries(seconds[skill] ?? {}).sort(([left], [right]) =>
        left < right ? -1 : 1,
      );
      return `  ${JSON.stringify(skill)}: {\n${entries
        .map(([key, value]) => `    ${JSON.stringify(key)}: ${value},`)
        .join("\n")}\n  },`;
    })
    .join("\n");
  return `export const ${name}: Readonly<Record<string, Readonly<Record<string, number>>>> = {\n${body}\n};\n`;
}

export function measure(runId: string): Seconds {
  const jobs = ghApiJson(`repos/{owner}/{repo}/actions/runs/${runId}/jobs?per_page=100`) as {
    jobs: { id: number; name: string; conclusion: string | null }[];
  };
  const legs = jobs.jobs.filter(({ name }) => name.startsWith("checks ("));
  if (legs.length === 0 || legs.some(({ conclusion }) => conclusion !== "success")) {
    throw new Error(`Run ${runId} must have every leg succeed, with at least one leg.`);
  }
  return secondsOfLogs(
    legs.map(({ id }) => ghApiText(`repos/{owner}/{repo}/actions/jobs/${id}/logs`)),
  );
}

const isEntrypoint =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename);
if (isEntrypoint) {
  const runId = process.argv[2];
  if (runId === undefined || !/^\d+$/.test(runId)) {
    console.error("Usage: node scripts/measure-skill-checks.ts <run-id>");
    process.exit(1);
  }
  writeFileSync(
    join(repositoryRoot, "scripts/skill-check-seconds.ts"),
    renderSeconds("checkSeconds", overlaySeconds(checkSeconds, measure(runId))),
  );
}
