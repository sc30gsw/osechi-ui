import { readFileSync } from "node:fs";
import {
  type AgentsSources,
  agentsFile,
  agentsMarkdownOf,
  pageFile,
  rulesFolder,
} from "#/scripts/agents-md.ts";
import { gitRun, pushesIn } from "#/scripts/git.ts";
import { rulesOf } from "#/scripts/rules-table.ts";

function showAt(tip: string, path: string): string {
  const run = gitRun(["show", `${tip}:${path}`]);
  return run.status === 0 ? run.stdout : "";
}

function sourcesAt(tip: string): AgentsSources | undefined {
  const listing = gitRun(["ls-tree", tip, `${rulesFolder}/`]).stdout.trim();
  if (listing === "") return undefined;
  const entries = listing.split("\n").map((line) => {
    const [meta = "", path = ""] = line.split("\t");
    return { isFile: meta.split(" ")[1] === "blob", name: path.slice(rulesFolder.length + 1) };
  });
  const files = entries.filter(({ isFile, name }) => isFile && name !== pageFile);
  return {
    page: showAt(tip, `${rulesFolder}/${pageFile}`),
    rules: new Map(files.map(({ name }) => [name, showAt(tip, `${rulesFolder}/${name}`)])),
    folders: entries.filter(({ isFile }) => !isFile).map(({ name }) => name),
  };
}

function problemsAt(tip: string): readonly string[] {
  const sources = sourcesAt(tip);
  const written = sources === undefined ? undefined : agentsMarkdownOf(sources);
  return [
    ...(written?.problems ?? []),
    ...rulesOf(written?.markdown ?? showAt(tip, agentsFile)).problems,
  ];
}

const pushed = new Map(
  pushesIn(readFileSync(0, "utf8")).map(({ localSha, remoteRef }) => [localSha, remoteRef]),
);
const problems = [...pushed].flatMap(([tip, ref]) =>
  problemsAt(tip).map((problem) => `${ref}: ${problem}`),
);
for (const problem of problems) console.error(`Refused: ${problem}`);
process.exit(problems.length === 0 ? 0 : 1);
