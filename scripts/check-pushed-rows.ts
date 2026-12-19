import { spawnSync } from "node:child_process";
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

function blobTexts(ids: readonly string[]): string[] {
  const { stdout } = spawnSync("git", ["cat-file", "--batch"], {
    input: `${ids.join("\n")}\n`,
    maxBuffer: 1 << 28,
  });
  const texts: string[] = [];
  let at = 0;
  for (const id of ids) {
    const lineEnd = stdout.indexOf("\n", at);
    const size = Number(stdout.subarray(at, lineEnd).toString().split(" ")[2]);
    if (lineEnd < 0 || Number.isNaN(size))
      throw new Error(`git cat-file --batch has no blob ${id}`);
    texts.push(stdout.subarray(lineEnd + 1, lineEnd + 1 + size).toString("utf8"));
    at = lineEnd + 2 + size;
  }
  return texts;
}

function sourcesAt(tip: string): AgentsSources | undefined {
  const listing = gitRun(["ls-tree", "-z", tip, `${rulesFolder}/`]).stdout;
  if (listing === "") return undefined;
  const entries = listing
    .split("\0")
    .filter((line) => line !== "")
    .map((line) => {
      const [meta = "", path = ""] = line.split("\t");
      const [, type, id = ""] = meta.split(" ");
      return { isFile: type === "blob", id, name: path.slice(rulesFolder.length + 1) };
    });
  const files = entries.filter(({ isFile }) => isFile);
  const texts = blobTexts(files.map(({ id }) => id));
  const textOf = new Map(files.map(({ name }, index) => [name, texts[index] ?? ""]));
  return {
    page: textOf.get(pageFile) ?? "",
    rules: new Map([...textOf].filter(([name]) => name !== pageFile)),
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
