import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { git } from "#/scripts/git.ts";
import { type PullRequestRecord, recordIn } from "#/scripts/pull-request-check/record.ts";

type Opened = { readonly number: number; readonly base: string };
type Opening = {
  readonly branch: string;
  readonly base: string;
  readonly title: string;
  readonly bodyFile: string;
};

export type Forge = {
  readonly remote: string;
  readonly openOn: (cwd: string, branch: string) => Opened | undefined;
  readonly create: (cwd: string, opening: Opening) => readonly [string, ...string[]];
};

const repositoryIn = /[/:]@?(?<repository>[^/:]+\/[^/]+?)(?:\.git)?\/?$/;

function repositoryAt(cwd: string, remote: string): string {
  const url = git(["remote", "get-url", remote], { cwd }).trim();
  const repository = repositoryIn.exec(url)?.groups?.repository;
  if (repository === undefined) throw new Error(`${remote} names no repository: ${url}`);
  return repository;
}

function outputOf(cwd: string, [command, ...args]: readonly [string, ...string[]]): string {
  const run = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  if (run.status !== 0)
    throw new Error(`${command} ${args.slice(0, 2).join(" ")} ended with ${run.status}.`);
  return run.stdout.trim();
}

function firstOf(text: string): Opened | undefined {
  const [first]: readonly Opened[] = JSON.parse(text);
  return first;
}

function openOnSource(cwd: string, branch: string, fields: string, shape: string): string {
  const repository = repositoryAt(cwd, "source");
  const list = ["pr", "list", "-R", repository, "--head", branch, "--json", fields, "--jq", shape];
  return outputOf(cwd, ["src", ...list]);
}

export function headOnSource(cwd: string, branch: string): string | undefined {
  return openOnSource(cwd, branch, "headRefOid", ".[0].headRefOid // empty") || undefined;
}

export const source: Forge = {
  remote: "source",
  openOn: (cwd, branch) =>
    firstOf(
      openOnSource(cwd, branch, "number,baseRefName", "[.[] | { number, base: .baseRefName }]"),
    ),
  create: (cwd, { branch, base, title, bodyFile }) => [
    "src",
    "pr",
    "create",
    "-R",
    repositoryAt(cwd, "source"),
    "--head",
    branch,
    "--base",
    base,
    "--title",
    title,
    "--body-file",
    bodyFile,
  ],
};

export const github: Forge = {
  remote: "origin",
  openOn(cwd, branch) {
    const repository = repositoryAt(cwd, "origin");
    const head = encodeURIComponent(`${repository.split("/")[0]}:${branch}`);
    return firstOf(
      outputOf(cwd, [
        "gh",
        "api",
        `repos/${repository}/pulls?state=open&head=${head}`,
        "--jq",
        "[.[] | { number, base: .base.ref }]",
      ]),
    );
  },
  create: (cwd, { branch, base, title, bodyFile }) => [
    "gh",
    "api",
    `repos/${repositoryAt(cwd, "origin")}/pulls`,
    "-f",
    `head=${branch}`,
    "-f",
    `base=${base}`,
    "-f",
    `title=${title}`,
    "-F",
    `body=@${bodyFile}`,
    "--jq",
    ".html_url",
  ],
};

const mostLooks = 24;
const mostFailures = 3;
const betweenLooks = 5000;

async function untilSeen<Seen>(what: string, look: () => Seen | undefined): Promise<Seen> {
  const failures: unknown[] = [];
  for (let looks = 1; looks <= mostLooks && failures.length < mostFailures; looks += 1) {
    if (looks > 1) await wait(betweenLooks);
    try {
      const seen = look();
      if (seen !== undefined) return seen;
    } catch (error) {
      failures.push(error);
    }
  }
  throw new Error([`${what} was not seen.`, ...failures.slice(-1)].join(" "));
}

const linesOf = (body: string) => body.replaceAll("\r\n", "\n").trim();

export async function keepBodyOnGithub(
  cwd: string,
  branch: string,
  bodyFile: string,
): Promise<void> {
  const written = linesOf(readFileSync(bodyFile, "utf8"));
  const bodyOnGithub = () => {
    const opened = github.openOn(cwd, branch);
    if (opened === undefined) return undefined;
    const address = `repos/${repositoryAt(cwd, "origin")}/pulls/${opened.number}`;
    return linesOf(outputOf(cwd, ["gh", "api", address, "--jq", ".body"]));
  };
  if ((await untilSeen("The pull request on GitHub", bodyOnGithub)) === written) return;
  process.stdout.write("GitHub changed the body. Sending it again through TanStack Source.\n");
  const copy = await untilSeen("Its copy on TanStack Source", () => source.openOn(cwd, branch));
  const repository = repositoryAt(cwd, "source");
  outputOf(cwd, ["src", "pr", "edit", `${copy.number}`, "-R", repository, "-F", bodyFile]);
  await untilSeen("The body as it was written", () => bodyOnGithub() === written || undefined);
}

type Billing = {
  readonly publicCi: { readonly usedMilli: number; readonly freeMilli: number };
  readonly enabled: boolean;
  readonly left: { readonly ciMilli: number };
  readonly overageEnabled: boolean;
  readonly creditsBalance: number;
  readonly period: { readonly end: number };
};

export function minutesSpentUntil(cwd: string): string | undefined {
  const asked = "enabled,left,publicCi,overageEnabled,creditsBalance,period";
  try {
    const { enabled, left, publicCi, overageEnabled, creditsBalance, period }: Billing = JSON.parse(
      outputOf(cwd, ["src", "billing", "view", "--json", asked]),
    );
    const spent = left.ciMilli <= 0 && publicCi.usedMilli >= publicCi.freeMilli;
    return enabled && spent && !overageEnabled && creditsBalance <= 0
      ? new Date(period.end).toISOString().slice(0, 10)
      : undefined;
  } catch {
    return undefined;
  }
}

type Run = { readonly id: string; readonly headSha: string; readonly status: string };

export function runOnSource(
  cwd: string,
  { head, base }: Pick<PullRequestRecord, "head" | "base">,
  branch: string,
): string | undefined {
  const { items }: { readonly items: readonly Run[] } = JSON.parse(
    outputOf(cwd, [
      "src",
      "ci",
      "runs",
      "--workflow",
      "pull-request",
      "--branch",
      branch,
      "--json",
    ]),
  );
  return items
    .filter(({ headSha, status }) => headSha === head && status !== "cancelled")
    .find(({ id }) => {
      const { inputs } = JSON.parse(outputOf(cwd, ["src", "ci", "view", id, "--json"]));
      return recordIn(String(inputs?.record))?.base === base;
    })?.id;
}
