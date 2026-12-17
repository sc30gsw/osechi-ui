import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import semver from "semver";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { cleanEnvironment, gitIn, installIfNeeded } from "#/scripts/worktree-run.ts";

type Engine = { readonly name: string; readonly executable: string; readonly present: boolean };

export type CheckoutProbe = {
  readonly head: string;
  readonly directory: string;
  readonly install: { readonly ok: true } | { readonly ok: false; readonly output: string };
  readonly node: { readonly running: string; readonly range: string | undefined };
  readonly engines: { readonly listed: readonly Engine[] } | { readonly unread: string };
};

export function reviewCheckoutReport({ head, directory, install, node, engines }: CheckoutProbe): {
  readonly lines: string[];
  readonly problems: string[];
} {
  const nodeAccepted =
    node.range !== undefined &&
    semver.satisfies(node.running, node.range, { includePrerelease: true });
  const listed = "listed" in engines ? engines.listed : [];
  return {
    lines: [
      `Checkout of ${head} at ${directory}`,
      `Dependencies: ${install.ok ? "installed" : "not installed"}`,
      `Node ${node.running}, engines.node ${node.range ?? "unset"}`,
      ...listed.map(
        ({ name, executable, present }) =>
          `${name}: ${present ? executable : `missing, Playwright looks for ${executable}`}`,
      ),
    ],
    problems: [
      ...(install.ok
        ? []
        : [`pnpm install --frozen-lockfile failed in ${directory}: ${install.output.trim()}`]),
      ...(nodeAccepted
        ? []
        : [
            node.range === undefined
              ? `package.json at ${head} sets no engines.node, so no Node version can be checked.`
              : `Node ${node.running} runs, and engines.node at ${head} asks for ${node.range}. Put a Node that ${node.range} accepts first on PATH.`,
          ]),
      ...("unread" in engines
        ? [`Playwright's browser paths could not be read in ${directory}: ${engines.unread.trim()}`]
        : listed
            .filter(({ present }) => !present)
            .map(
              ({ name }) =>
                `${name} is not installed, so a review here cannot run its tests. Name it as missing in the reviewer's brief, or review where it is installed.`,
            )),
    ],
  };
}

const listEngines = `const { engineNames, browserType } = await import("./scripts/browser-engines.mjs");
console.log(JSON.stringify(engineNames.map((name) => ({ name, executable: browserType(name).executablePath() }))));`;

const errorLine = /^\w*Error\b/;

function enginesIn(directory: string): CheckoutProbe["engines"] {
  const run = spawnSync(process.execPath, ["--input-type=module", "-e", listEngines], {
    cwd: directory,
    env: cleanEnvironment(),
    encoding: "utf8",
  });
  if (run.status !== 0) {
    const output = run.stderr || run.stdout;
    return { unread: output.split("\n").find((line) => errorLine.test(line)) ?? output };
  }
  const found: { name: string; executable: string }[] = JSON.parse(run.stdout);
  return {
    listed: found.map(({ name, executable }) => ({
      name,
      executable,
      present: existsSync(executable),
    })),
  };
}

function installIn(directory: string): CheckoutProbe["install"] {
  try {
    installIfNeeded(directory);
  } catch (error) {
    return { ok: false, output: error instanceof Error ? error.message : String(error) };
  }
  return existsSync(join(directory, "node_modules"))
    ? { ok: true }
    : { ok: false, output: "no node_modules after the install" };
}

function checkoutOf(head: string): string {
  const commit = gitIn(repositoryRoot, ["rev-parse", "--verify", `${head}^{commit}`]).trim();
  const directory = join(dirname(repositoryRoot), `review-${commit.slice(0, 8)}`);
  if (!existsSync(directory)) {
    gitIn(repositoryRoot, ["worktree", "add", "--detach", directory, commit]);
  } else if (gitIn(directory, ["rev-parse", "HEAD"]).trim() !== commit) {
    throw new Error(`${directory} holds another commit than ${head}. Remove it and run again.`);
  }
  return directory;
}

if (import.meta.main) {
  const head = process.argv[2];
  if (head === undefined) throw new Error("Usage: node scripts/review-checkout.ts <head>");
  const directory = checkoutOf(head);
  const manifest = JSON.parse(readFileSync(join(directory, "package.json"), "utf8"));
  const { lines, problems } = reviewCheckoutReport({
    head,
    directory,
    install: installIn(directory),
    node: { running: process.versions.node, range: manifest.engines?.node },
    engines: enginesIn(directory),
  });
  for (const line of lines) console.log(line);
  for (const problem of problems) console.error(problem);
  process.exitCode = problems.length === 0 ? 0 : 1;
}
