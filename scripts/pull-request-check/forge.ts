import { spawnSync } from "node:child_process";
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

export const source: Forge = {
  remote: "source",
  openOn: (cwd, branch) =>
    firstOf(
      outputOf(cwd, [
        "src",
        "pr",
        "list",
        "-R",
        repositoryAt(cwd, "source"),
        "--head",
        branch,
        "--json",
        "number,baseRefName",
        "--jq",
        "[.[] | { number, base: .baseRefName }]",
      ]),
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

type Run = { readonly id: string; readonly headSha: string; readonly status: string };

export function runOnSource(
  cwd: string,
  { head, base }: PullRequestRecord,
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
