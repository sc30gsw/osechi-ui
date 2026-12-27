import { spawnSync } from "node:child_process";
import {
  existsSync,
  globSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  readlinkSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, dirname, join, matchesGlob } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { engineNames } from "#/scripts/browser-engines.mjs";
import { frontMatterOf, outsideSkills } from "#/scripts/package-skills.ts";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import { installedVp, judgedComponents } from "#/scripts/repository.ts";
import {
  outsideGeneratedOrInstalled,
  repositoryRoot,
  rootManifest,
  trackedFiles,
  workflowFiles,
  workspaceFile,
} from "#/tests/support/workspace.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { gitInScratchRepository } from "#/tests/support/git.ts";
import { exportsOf, parse } from "#/scripts/syntax.ts";
import {
  buildOutputs,
  coveredCellsOf,
  coveredCodeHeader,
  coveredCodeHeaderProblems,
  coveredEntriesOf,
  coversPath,
  featureTestTitleProblems,
  formalSkillPrefix,
  ignoredByGit,
  namedPathIsThere,
  skillDocuments,
  trackedIgnoredFilesIn,
  verificationSkillKind,
  verificationSkillPrefix,
} from "#/scripts/verification-skills.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { validateChecks, type Run, type SkillChecks } from "#/scripts/skill-checks.ts";
import { repositoryTree } from "#/scripts/run-skill-checks.ts";
import { cleanEnvironment } from "#/scripts/worktree-run.ts";
import { isModelFile, kernelModules } from "#/scripts/formal-verification.ts";

const skillsDirectory = join(repositoryRoot, ".agents/skills");
const linkedSkillsDirectory = join(repositoryRoot, ".claude/skills");
const agentsDirectory = join(repositoryRoot, ".claude/agents");
const e2eRunCommand = "vp run e2e run";
const verifyWithPrivateTerms =
  /- run: vp run verify\n\s+env:\n\s+OSECHI_PRIVATE_TERMS: \$\{\{ secrets\.OSECHI_PRIVATE_TERMS \}\}$/m;
const backticked = /`([^`]+)`/g;
const versionPrefix = /^[\^~]/;

const packageSkillIgnoreFile = ".gitignore";
const packageSkillEntries = [
  packageSkillIgnoreFile,
  ...outsideSkills()
    .filter(({ source }) => source === "package")
    .map(({ name }) => name),
];

const skillNames = readdirSync(skillsDirectory)
  .filter((name) => !packageSkillEntries.includes(name))
  .sort();

function escapeForRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function skillText(name: string): string {
  const file = join(skillsDirectory, name, "SKILL.md");
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}

const checkSkillNames = skillNames.filter((name) =>
  ["check", "formal"].includes(verificationSkillKind(join(skillsDirectory, name)) ?? ""),
);

function copiedOutsideSkills(): string[] {
  return outsideSkills()
    .filter(({ source }) => source !== "package")
    .map(({ name }) => name);
}

function projectSkillDocuments(pattern?: string): ReturnType<typeof skillDocuments> {
  const copied = copiedOutsideSkills();
  return skillNames
    .filter((name) => !copied.includes(name))
    .flatMap((name) => skillDocuments(join(skillsDirectory, name), pattern));
}

function read(path: string): string {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

const processByName = /\b(pkill|killall|pgrep|pidof)\b/;

function processesByNameIn(file: string, text: string): string[] {
  return text.split("\n").flatMap((line, index) => {
    const command = processByName.exec(line)?.[1];
    return command === undefined
      ? []
      : [
          `${file}:${index + 1} finds or stops a process by its name with \`${command}\`. Start a server with \`node scripts/app-server.ts start <name> <command…>\` and stop it with \`node scripts/app-server.ts stop <name>\`, which signals only the pid its pidfile holds.`,
        ];
  });
}

test(
  "no document or TypeScript file of a project skill names pkill, killall, pgrep or pidof",
  { tags: ["rule:project-skill-no-process-by-name"] },
  () => {
    const files = projectSkillDocuments("**/*.{md,ts}");

    expect(files.map(({ path }) => path)).toEqual(
      expect.arrayContaining([
        ".agents/skills/verify-storybook/SKILL.md",
        ".agents/skills/verify-color-scheme/checks.ts",
      ]),
    );
    expect(files.flatMap(({ path, text }) => processesByNameIn(path, text))).toEqual([]);
  },
);

test(
  "the Cleanup line verify-storybook had before this rule, which listed processes by name, is refused",
  { tags: ["rule:project-skill-no-process-by-name"] },
  () => {
    const pastCleanup =
      'The test closes its static server and its browsers. To confirm, run `pgrep -af "storybook (dev|build)"` and kill nothing by name. A plain `storybook` pattern also matches the shell that ran the drive.';

    expect(processesByNameIn(".agents/skills/verify-storybook/SKILL.md", pastCleanup)).toEqual([
      expect.stringContaining(
        ".agents/skills/verify-storybook/SKILL.md:1 finds or stops a process by its name with `pgrep`",
      ),
    ]);
  },
);

test(
  "every skill is named for its directory, described, and linked from .claude/skills",
  { tags: ["rule:skill-outside-repository-one"] },
  () => {
    const violations = skillNames.flatMap((name) => {
      const file = join(skillsDirectory, name, "SKILL.md");
      const problems: string[] = [];
      if (!existsSync(file)) return [`.agents/skills/${name}: add a SKILL.md.`];
      const front = frontMatterOf(readFileSync(file, "utf8"));
      if (front.name !== name)
        problems.push(
          `.agents/skills/${name}/SKILL.md: name must be "${name}", not "${front.name}".`,
        );
      if (!front.description)
        problems.push(
          `.agents/skills/${name}/SKILL.md: add a description that says when to use it.`,
        );
      const link = join(linkedSkillsDirectory, name);
      const linked =
        existsSync(link) &&
        lstatSync(link).isSymbolicLink() &&
        readlinkSync(link) === `../../.agents/skills/${name}`;
      if (!linked)
        problems.push(
          `.claude/skills/${name}: make it a symbolic link to ../../.agents/skills/${name}.`,
        );
      return problems;
    });
    const dangling = readdirSync(linkedSkillsDirectory)
      .filter((name) => !skillNames.includes(name) && !packageSkillEntries.includes(name))
      .map((name) => `.claude/skills/${name}: remove it, there is no .agents/skills/${name}.`);

    expect(skillNames.length).toBeGreaterThan(0);
    expect([...violations, ...dangling]).toEqual([]);
  },
);

const inBackticks = /`([^`\s]+)`/g;
const afterThePath = /(?:[:#].*|[.,;…]+)$/;
const notOnePath = /[*?{}<>[\]$]/;

function trackedTopLevelFolders(): string[] {
  return [
    ...new Set(
      trackedFiles()
        .filter((path) => path.includes("/"))
        .map((path) => `${path.slice(0, path.indexOf("/"))}/`),
    ),
  ];
}

function missingPathsOf(
  text: string,
  topLevelFolders: readonly string[],
  exists: (path: string) => boolean,
): string[] {
  const named = [...text.matchAll(inBackticks)].map(([, token]) => token.replace(afterThePath, ""));
  return [...new Set(named)].filter(
    (path) =>
      topLevelFolders.some((folder) => path.startsWith(folder)) &&
      !notOnePath.test(path) &&
      !exists(path),
  );
}

test("a path a skill or a rule names is checked when it starts with a folder git tracks at the top of the repository, up to its first : or # and without the marks that end a sentence, and a glob or a placeholder is no path", () => {
  const topLevelFolders = ["apps/", "packages/", "tests/"];
  const text = [
    "`tests/support/model.ts`, `apps/x/README.md`.",
    "`packages/a/src/b.ts:12`, `packages/a/src/b.ts:12-20`, `packages/a/src/b.ts:3:4`,",
    "`packages/a/src/b.ts#L10`, `packages/a/src/b.ts#L10-L20`, `packages/a/src/b.ts:` and `packages/a/src/b.ts...`;",
    "`packages/a/src/b.ts:declarable`, `packages/a/src/b.ts#usage`, `packages/a/src/b.ts:on-click#L2`;",
    "`packages/*/src`, `tests/<file>.test.ts`, `packages/a/src/{a,b}.ts`, `tests/[name].ts`, `tests/$file.ts`;",
    "`docs/x.md` is under no tracked folder, and `vite.config.ts` and `preview.ts` are under no folder.",
  ].join("\n");
  const exists = (path: string) => path === "packages/a/src/b.ts";

  expect(missingPathsOf(text, topLevelFolders, exists)).toEqual([
    "tests/support/model.ts",
    "apps/x/README.md",
  ]);
});

test(
  "no file git tracks is one that .gitignore ignores, so a file a tool writes and the repository ignores is never committed",
  { tags: ["rule:no-tracked-ignored-file"] },
  async () => {
    const tree = { ".gitignore": "*.lock\n", "kept.ts": "", "a/run.lock": "" };

    await inTemporaryTree(tree, (root) => {
      gitInScratchRepository(root, ["init", "-q"]);
      gitInScratchRepository(root, ["add", "-f", "."]);

      expect(trackedIgnoredFilesIn(root)).toEqual(["a/run.lock"]);
    });
    expect(
      trackedIgnoredFilesIn(repositoryRoot).map(
        (file) =>
          `${file}: git tracks it and .gitignore ignores it. Remove it with git rm --cached.`,
      ),
    ).toEqual([]);
  },
);

test("a path under a folder git ignores counts as named only inside a build output the repository declares, so the check gives the same result before and after the build writes it", async () => {
  const text = [
    "`apps/site/dist` and `apps/site/dist/index.html`, which the build writes;",
    "`apps/other/dist`, which no build declares; `apps/site/package.json`; `apps/site/gone.ts`.",
  ].join("\n");
  const outputs = [{ folder: "apps/site/dist", script: "build" }];
  const tree = {
    ".gitignore": "dist\n",
    "apps/site/package.json": JSON.stringify({ scripts: { build: "vp build" } }),
  };

  await inTemporaryTree(tree, (root) => {
    gitInScratchRepository(root, ["init", "-q"]);
    gitInScratchRepository(root, ["add", "."]);
    const missing = () => missingPathsOf(text, ["apps/"], namedPathIsThere(root, outputs));
    const unbuilt = missing();
    mkdirSync(join(root, "apps/site/dist"));
    writeFileSync(join(root, "apps/site/dist/index.html"), "");
    mkdirSync(join(root, "apps/other/dist"), { recursive: true });
    const built = missing();

    expect(unbuilt).toEqual(["apps/other/dist", "apps/site/gone.ts"]);
    expect(built).toEqual(unbuilt);
  });
});

test("every build output a skill may name is a folder git ignores, written by a script of the package.json beside it", () => {
  const violations = buildOutputs.flatMap(({ folder, script }) => {
    const manifest = join(dirname(folder), "package.json");
    const scripts: unknown = Reflect.get(JSON.parse(read(manifest)), "scripts");
    return [
      ...(ignoredByGit(repositoryRoot, folder)
        ? []
        : [`${folder}: git does not ignore it, so it is no build output.`]),
      ...(typeof scripts === "object" && scripts !== null && script in scripts
        ? []
        : [`${folder}: ${manifest} has no script ${script} that writes it.`]),
    ];
  });

  expect(violations).toEqual([]);
});

function documentsOutsideSkills(): { path: string; text: string }[] {
  return [
    "AGENTS.md",
    "ROADMAP.md",
    ...trackedFiles().filter((path) => /^packages\/[^/]+\/README\.md$/.test(path)),
  ].map((path) => ({ path, text: read(path) }));
}

test("every path a project-owned skill, a package README, AGENTS.md or ROADMAP.md names in backticks under a folder git tracks at the top of the repository exists, or lies in a build output the repository declares, so a step cannot name a file that moved or is gone", () => {
  const documents = [...projectSkillDocuments(), ...documentsOutsideSkills()];
  const topLevelFolders = trackedTopLevelFolders();
  const isThere = namedPathIsThere(repositoryRoot, buildOutputs);
  const violations = documents.flatMap(({ path: document, text }) =>
    missingPathsOf(text, topLevelFolders, isThere).map(
      (path) => `${document}: ${path} does not exist. Point at its new path.`,
    ),
  );

  expect(documentsOutsideSkills().map(({ path }) => path)).toContain("packages/core/README.md");
  expect(documents.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

const agentsFileByteLimit = 4000;

test("AGENTS.md stays short and .agents/rules stays gone, since a rule is a check and its failure message says what to do", () => {
  expect(
    Buffer.byteLength(read("AGENTS.md")),
    "AGENTS.md is too long. Put each rule in a check and say what to do in its failure message.",
  ).toBeLessThanOrEqual(agentsFileByteLimit);
  expect(
    trackedFiles().filter((file) => file.startsWith(".agents/rules/")),
    "Delete these files. A rule is a check, and its failure message says what to do.",
  ).toEqual([]);
});

test("every agent is named for its file and is started by an installed skill", () => {
  const agentFiles = readdirSync(agentsDirectory).filter((file) => file.endsWith(".md"));
  const skillTexts = skillNames
    .map((name) => join(skillsDirectory, name, "SKILL.md"))
    .filter((file) => existsSync(file))
    .map((file) => readFileSync(file, "utf8"));
  const violations = agentFiles.flatMap((file) => {
    const name = basename(file, ".md");
    const problems: string[] = [];
    const front = frontMatterOf(readFileSync(join(agentsDirectory, file), "utf8"));
    if (front.name !== name)
      problems.push(`.claude/agents/${file}: name must be "${name}", not "${front.name}".`);
    const startedBy = new RegExp(`subagent_type:\\s*["\`]?${escapeForRegExp(name)}(?![\\w-])`);
    if (!skillTexts.some((text) => startedBy.test(text)))
      problems.push(
        `.claude/agents/${file}: no skill in .agents/skills starts it with subagent_type: "${name}". Remove the agent, or install the skill that starts it.`,
      );
    return problems;
  });

  expect(agentFiles.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

const namedSource = /`([\w./-]+\.(?:ts|tsx|mjs))`:/g;
const identifier = /^[A-Za-z_$][\w$]*$/;

function exportedNamesOf(file: string): string[] {
  const { functions, types, others } = exportsOf(parse(join(repositoryRoot, file)));
  return [...functions, ...types, ...others];
}

test("every name a check skill's covered-code cell gives after a source file and a colon is exported by that file, so a rename or a move cannot leave the table naming what is gone", () => {
  const violations = checkSkillNames.flatMap((name) => {
    const text = readFileSync(join(skillsDirectory, name, "SKILL.md"), "utf8");
    const coveredCells = text
      .split("\n")
      .filter((line) => line.startsWith("| `"))
      .map((line) => line.slice(2).split(" | ")[0]);
    return coveredCells.flatMap((cell) => {
      const starts = [...cell.matchAll(namedSource)];
      return starts.flatMap((start, index) => {
        const file = start[1];
        if (!existsSync(join(repositoryRoot, file))) return [];
        const segment = cell.slice(
          (start.index ?? 0) + start[0].length,
          starts[index + 1]?.index ?? cell.length,
        );
        const exported = exportedNamesOf(file);
        return [...segment.matchAll(backticked)]
          .map(([, named]) => named)
          .filter((named) => identifier.test(named) && !exported.includes(named))
          .map(
            (named) =>
              `.agents/skills/${name}/SKILL.md: the covered-code cell names ${named} after ${file}, which does not export it. Name the file that does, or drop the name.`,
          );
      });
    });
  });

  expect(violations).toEqual([]);
});

function readRepositoryFile(path: string): string | undefined {
  const file = join(repositoryRoot, path);
  return existsSync(file) && statSync(file).isFile() ? readFileSync(file, "utf8") : undefined;
}

const plain = `${verificationSkillPrefix}tabs`;
const formal = `${formalSkillPrefix}tabs`;

function runsOf(checks: SkillChecks): readonly Run[] {
  return [...checks.run, ...checks.breaks.flatMap((entry) => entry.steps.map((step) => step.run))];
}

function isFormalRun(run: Run): boolean {
  return run.tool === "tlc";
}

function formalNamingProblems(name: string, text: string, checks: SkillChecks): string[] {
  const formalRuns = runsOf(checks).filter(isFormalRun);
  const formalNamed = name.startsWith(formalSkillPrefix);
  const where = `.agents/skills/${name}/SKILL.md`;
  const problems: string[] = [];
  if (formalRuns.length > 0 && !formalNamed) {
    problems.push(
      `${where}: its checks.ts runs formal verification, so name it ${formalSkillPrefix}${name.replace(verificationSkillPrefix, "")}.`,
    );
  }
  if (formalNamed && formalRuns.length === 0) {
    problems.push(
      `${where}: a ${formalSkillPrefix}* skill's checks.ts runs no TLC model. Run one, or name the skill ${verificationSkillPrefix}*.`,
    );
  }
  return problems;
}

function checksWithRuns(run: readonly Run[]): SkillChecks {
  return { run, breaks: [] };
}

function checksWithBreakRun(run: Run): SkillChecks {
  return {
    run: [],
    breaks: [
      {
        name: "fixture",
        why: "fixture",
        edits: [{ file: "fixture.ts", replace: "old", with: "new" }],
        steps: [{ run, expect: { fail: [{ file: "fixture.ts" }] } }],
      },
    ],
  };
}

test("the formal-verification naming rule reads a skill's typed runs, not shell text", () => {
  const model = { tool: "tlc", model: "formal/tabs/RovingList.tla" } as const;
  const vitest = { tool: "vitest", files: ["packages/core/tests/tabs.test.ts"] } as const;
  expect(formalNamingProblems(plain, "", checksWithRuns([model])).join("\n")).toContain(
    `name it ${formal}`,
  );
  expect(formalNamingProblems(formal, "", checksWithRuns([vitest])).join("\n")).toContain(
    "runs no TLC model",
  );
  expect(formalNamingProblems(formal, "", checksWithRuns([model]))).toEqual([]);
  expect(formalNamingProblems(plain, "", checksWithBreakRun(model)).join("\n")).toContain(
    `name it ${formal}`,
  );
});

async function checksOfSkill(name: string): Promise<SkillChecks> {
  const modulePath = join(skillsDirectory, name, "checks.ts");
  const loaded: unknown = await import(pathToFileURL(modulePath).href);
  const checks =
    typeof loaded === "object" && loaded !== null ? Reflect.get(loaded, "default") : undefined;
  if (checks === undefined) throw new Error(`${modulePath} has no default export.`);
  return checks as SkillChecks;
}

async function checksOfEverySkill(): Promise<readonly (readonly [string, SkillChecks])[]> {
  return Promise.all(
    checkSkillNames.map(async (name) => [name, await checksOfSkill(name)] as const),
  );
}

test(
  `a skill whose typed check runs a TLC model is named ${formalSkillPrefix}*, and every other verification skill is named ${verificationSkillPrefix}*`,
  { tags: ["rule:skill-check-runs-tlc"] },
  async () => {
    const violations = (await checksOfEverySkill()).flatMap(([name, checks]) =>
      formalNamingProblems(name, skillText(name), checks),
    );

    expect(violations).toEqual([]);
  },
);

const shellBlockInfos = new Set([
  "",
  "bash",
  "sh",
  "shell",
  "console",
  "zsh",
  "fish",
  "ksh",
  "terminal",
]);

function shellCommandProblems(name: string, text: string): string[] {
  const where = `.agents/skills/${name}/SKILL.md`;
  return parseMarkdown(text)
    .blocks.filter(({ info }) => shellBlockInfos.has(info))
    .flatMap(({ lines }) => lines)
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .filter((line) => !line.startsWith("node scripts/run-skill-checks.ts "))
    .map((line) => `${where}: shell command \`${line}\` is not a typed skill-check runner line.`);
}

test(
  "every check skill has a checks.ts whose typed runs and breaks validate against the repository tree",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const tree = repositoryTree(repositoryRoot);
    const violations = (await checksOfEverySkill()).flatMap(
      ([name, checks]) => validateChecks(name, checks, tree).problems,
    );

    expect(violations).toEqual([]);
  },
);

test(
  "every fenced shell block of a check skill holds only typed skill-check runner lines",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const violations = checkSkillNames.flatMap((name) =>
      shellCommandProblems(name, skillText(name)),
    );

    expect(violations).toEqual([]);
  },
);

function seedProblemsOf(
  name: string,
  checks: SkillChecks,
  readFile: (path: string) => string | undefined,
): string[] {
  return runsOf(checks).flatMap((run) => {
    if (run.tool !== "vitest") return [];
    const generated = run.files.some((file) => readFile(file)?.includes("assertProperty("));
    const seeded = run.seed !== undefined;
    return generated === seeded
      ? []
      : [
          `.agents/skills/${name}/checks.ts: a Vitest run ${seeded ? "sets a seed although none of its files" : "sets no seed although one of its files"} calls assertProperty.`,
        ];
  });
}

test(
  "a typed Vitest run sets OSECHI_PROPERTY_SEED exactly when one of its files runs a generated property",
  { tags: ["rule:rules-browser-node-story"] },
  async () => {
    const fixture: Record<string, string> = {
      "a.test.ts": "await assertProperty(context, property);\n",
      "b.test.ts": 'test("fixed", () => {});\n',
    };
    const readFixture = (file: string) => fixture[file];
    const generated = { tool: "vitest", files: ["a.test.ts"], seed: -1 } as const;
    const unseeded = { tool: "vitest", files: ["a.test.ts"] } as const;
    const fixed = { tool: "vitest", files: ["b.test.ts"] } as const;
    expect(seedProblemsOf("verify-x", checksWithRuns([generated]), readFixture)).toEqual([]);
    expect(seedProblemsOf("verify-x", checksWithRuns([unseeded]), readFixture)).toHaveLength(1);
    expect(
      seedProblemsOf("verify-x", checksWithRuns([{ ...fixed, seed: 1 }]), readFixture),
    ).toHaveLength(1);
    const violations = (await checksOfEverySkill()).flatMap(([name, checks]) =>
      seedProblemsOf(name, checks, readRepositoryFile),
    );

    expect(violations).toEqual([]);
  },
);

const inlineCode = /`([^`\n]+)`/g;
const openingFence = /^\s*(`{3,}|~{3,})/;
const closingFence = /^\s*(`{3,}|~{3,})\s*$/;
const commandSeparator = /&&|\|\||;|\|/;
const leadingAssignments = /^(?:[A-Z][A-Z0-9_]*=\S*\s+)*/;
const bareE2eCommand = /^(?:(?:npx|bunx)\s+(?:--yes\s+)?|pnpm\s+(?:exec\s+|dlx\s+)?)?e2e\s+\S/;

function codeOf(text: string): string[] {
  let open: string | undefined;
  return text.split("\n").flatMap((line) => {
    if (open === undefined) {
      open = openingFence.exec(line)?.[1];
      return open === undefined ? [...line.matchAll(inlineCode)].map(([, code]) => code) : [];
    }
    const closing = closingFence.exec(line)?.[1];
    if (closing !== undefined && closing[0] === open[0] && closing.length >= open.length) {
      open = undefined;
      return [];
    }
    return [line, ...[...line.matchAll(inlineCode)].map(([, code]) => code)];
  });
}

function bareE2eCommandsIn(text: string): string[] {
  return codeOf(text).filter((code) =>
    code
      .split(commandSeparator)
      .some((command) => bareE2eCommand.test(command.trim().replace(leadingAssignments, ""))),
  );
}

function filesUnderFolder(folder: string): string[] {
  return readdirSync(join(repositoryRoot, folder), { recursive: true, encoding: "utf8" })
    .map((path) => `${folder}/${path}`)
    .filter((path) => statSync(join(repositoryRoot, path)).isFile());
}

test(
  `every e2e command a project skill or MIGRATION.md gives runs through the root e2e script, \`${e2eRunCommand}\` and its siblings, which turns e2e's telemetry off`,
  { tags: ["rule:e2e-suite-config-ts"] },
  () => {
    for (const refused of [
      "Run `npx e2e run apps/a.e2e.ts`.",
      "Run `npx --yes e2e list`.",
      "Run `pnpm exec e2e doctor`.",
      "Run `E2E_TELEMETRY_DISABLED=1 npx e2e guide setup`.",
      "Bug bash it with `e2e explore`.",
      "```bash\nnpx e2e run apps/a.e2e.ts\n```",
      "~~~bash\nnpx e2e run apps/a.e2e.ts\n~~~",
      "## Run `npx e2e doctor` first",
      "~~~md\nRun `npx e2e run apps/a.e2e.ts`.\n~~~",
      "- Run it:\n\n  ```bash\n  npx e2e run apps/a.e2e.ts\n  ```",
      "```\nx\n```bash\nnpx e2e run apps/a.e2e.ts\n```",
    ]) {
      expect(bareE2eCommandsIn(refused), refused).toHaveLength(1);
    }
    for (const passed of [
      "Run `vp run e2e run apps/a.e2e.ts`.",
      "Run `vp run e2e doctor`.",
      "The e2e run needs all three engines, and `@e2e-dev/web` drives them.",
      "Read `.agents/skills/e2e/SKILL.md`.",
      "Read the `e2e` skill first.",
      "```bash\nvp run e2e list\n```",
      "1. Port the test.\n\n    e2e runs it in all three engines.\n",
    ]) {
      expect(bareE2eCommandsIn(passed), passed).toEqual([]);
    }
    const copied = copiedOutsideSkills();
    const files = [
      ...skillNames
        .filter((name) => !copied.includes(name))
        .flatMap((name) => filesUnderFolder(`.agents/skills/${name}`)),
      "MIGRATION.md",
    ];
    const violations = files.flatMap((file) =>
      bareE2eCommandsIn(read(file)).map(
        (line) =>
          `${file}: run e2e through the root script, as \`vp run e2e <command>\`, which turns its telemetry off: ${line.trim()}`,
      ),
    );

    expect(violations).toEqual([]);
  },
);

const decisionNumber = /\bQ\d{3}\b/;
const codeFile = /\.(?:ts|tsx|mts|mjs)$/;
const decisionRecords = "packages/*/spec/**";

function filesNamingADecision(files: readonly string[], text: (file: string) => string): string[] {
  return files.filter(
    (file) =>
      codeFile.test(file) && !matchesGlob(file, decisionRecords) && decisionNumber.test(text(file)),
  );
}

test(
  "no code file names an owner decision by its number, so a failure message gives its reason, but the spec entries that record the decision they follow",
  { tags: ["rule:code-file-names-owner"] },
  () => {
    const decision = ["Q", "186"].join("");
    const fixture: Record<string, string> = {
      "tests/a.test.ts": `expect(given, "runs deterministic steps only (${decision})").toEqual([]);`,
      "apps/b/tests/b.e2e.ts": `test("${decision}", () => {});`,
      "packages/core/spec/Tabs.ts": `decision: "${decision}",`,
      "tests/c.test.ts": 'expect(given, "runs deterministic steps only").toEqual([]);',
      "AGENTS.md": `(${decision})`,
    };

    expect(filesNamingADecision(Object.keys(fixture), (file) => fixture[file] ?? "")).toEqual([
      "tests/a.test.ts",
      "apps/b/tests/b.e2e.ts",
    ]);
    expect(filesNamingADecision(trackedFiles(), read)).toEqual([]);
  },
);

function filesUnder(path: string): string[] {
  const matched = globSync(path, { cwd: repositoryRoot, exclude: outsideGeneratedOrInstalled });
  return matched.flatMap((found) =>
    statSync(join(repositoryRoot, found)).isDirectory()
      ? globSync(`${found}/**`, {
          cwd: repositoryRoot,
          exclude: outsideGeneratedOrInstalled,
        }).filter((file) => statSync(join(repositoryRoot, file)).isFile())
      : [found],
  );
}

test(
  "every file a check skill covers sits in one covered-code cell of its tables, so a change to it is described in one place",
  { tags: ["rule:skills-agents-table-stay"] },
  () => {
    const violations = checkSkillNames.flatMap((name) => {
      const cells = coveredCellsOf(skillText(name)).map((paths) => [
        ...new Set(paths.flatMap(filesUnder)),
      ]);
      const files = [...new Set(cells.flat())];
      return files.flatMap((file) => {
        const holding = cells.flatMap((cell, index) => (cell.includes(file) ? [index + 1] : []));
        return holding.length > 1
          ? [
              `.agents/skills/${name}/SKILL.md: ${file} sits in covered-code cells ${holding.join(" and ")}, counted down the tables. Describe it in one of them.`,
            ]
          : [];
      });
    });

    expect(violations).toEqual([]);
  },
);

test("every covered-code entry of a check skill that names no catalog dependency matches a file from the repository root, so a change to that file selects the skill", () => {
  const dependencies = new Set(Object.keys(pnpmSettings().catalog));
  const violations = checkSkillNames.flatMap((name) =>
    coveredEntriesOf(skillText(name), repositoryRoot, name)
      .filter((entry) => !dependencies.has(entry) && filesUnder(entry).length === 0)
      .map(
        (entry) =>
          `.agents/skills/${name}/SKILL.md: the covered-code entry ${entry} matches no file from the repository root. Write its whole path.`,
      ),
  );

  expect(violations).toEqual([]);
});

test("coveredCodeHeaderProblems refuses a check or formal skill whose Covered code table uses another column header such as Source", () => {
  const broken =
    "## Covered code\n\n| Source | What this skill checks |\n| --- | --- |\n| `packages/core/src/a.ts` | A. |\n";
  const fixed =
    "## Covered code\n\n| Covered code | What this skill checks |\n| --- | --- |\n| `packages/core/src/a.ts` | A. |\n";

  expect(coveredCodeHeaderProblems("verify-formal-x", broken, repositoryRoot)).toEqual([
    expect.stringContaining('has no "Covered code" column header'),
  ]);
  expect(coveredCodeHeaderProblems("verify-formal-x", fixed, repositoryRoot)).toEqual([]);
});

test("featureTestTitleProblems refuses a feature line whose quoted test title is not declared in the named test file, and accepts string, template and %s titles", () => {
  const files: Record<string, string> = {
    "apps/a/tests/a.test.ts": 'test("kept test", () => {});\n',
    "apps/a/tests/a.e2e.ts":
      'test("moved test", () => {});\ntest(`in the ${scheme} scheme`, () => {});\n',
  };
  const readTest = (file: string) => files[file];
  const broken =
    '- **Moved.** `apps/a/tests/a.test.ts` drives "moved test".\n- **Template.** `apps/a/tests/a.e2e.ts` drives "in the %s scheme".\n';
  const fixed =
    '- **Moved.** `apps/a/tests/a.e2e.ts` drives "moved test".\n- **Template.** `apps/a/tests/a.e2e.ts` drives "in the %s scheme".\n';

  expect(
    featureTestTitleProblems(".agents/skills/verify-a/features/f.md", broken, readTest),
  ).toEqual([expect.stringContaining('names "moved test" in apps/a/tests/a.test.ts')]);
  expect(
    featureTestTitleProblems(".agents/skills/verify-a/features/f.md", fixed, readTest),
  ).toEqual([]);
});

test("every check and formal skill's Covered code table uses the Covered code column header so coveredEntriesOf finds at least one entry beyond checks.ts", () => {
  const violations = checkSkillNames.flatMap((name) =>
    coveredCodeHeaderProblems(name, skillText(name), repositoryRoot),
  );

  expect(violations).toEqual([]);
});

test("every feature file line that names a test file and quoted test titles points at a file that declares those titles", () => {
  const features = projectSkillDocuments("features/*.md");
  const violations = features.flatMap(({ path, text }) =>
    featureTestTitleProblems(path, text, readRepositoryFile),
  );

  expect(features.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("vp lint reads the checks.ts of every skill, so a syntax or type error in one fails vp check", () => {
  const checks = globSync(".agents/skills/*/checks.ts", { cwd: repositoryRoot });
  const { stdout } = spawnSync(installedVp, ["lint", "--format=json", ...checks], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  expect(checks.length).toBeGreaterThan(0);
  expect(JSON.parse(stdout)).toMatchObject({ number_of_files: checks.length });
});

test("stories-of refuses a component without a story file and names the file it looked for", () => {
  const { status, stderr } = spawnSync(process.execPath, ["scripts/stories-of.ts", "Nope"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  expect(status).toBe(2);
  expect(stderr).toContain("apps/storybook/src/Nope.stories.tsx: no such story file.");
});

test("a checked run never takes over the components that stories-of narrows the story spec to", () => {
  const before = process.env[judgedComponents];
  process.env[judgedComponents] = "Tabs";
  try {
    expect(cleanEnvironment()).not.toHaveProperty(judgedComponents);
  } finally {
    if (before === undefined) delete process.env[judgedComponents];
    else process.env[judgedComponents] = before;
  }
});

test("stories-loop runs the stories and story spec projects and story-spec.test.ts names the default-value arg fix", () => {
  expect(rootManifest().scripts?.["stories-loop"]).toBe(
    'vp test run --project "stories*" --project "story spec" apps/storybook/src apps/storybook/tests/story-spec.test.ts',
  );
  expect(read("apps/storybook/tests/story-spec.test.ts")).toContain(
    "give the default value as an arg in the story whose play checks it",
  );
});

function checkedCodeProblems(name: string, text: string, checks: SkillChecks): string[] {
  const where = `.agents/skills/${name}/SKILL.md`;
  const ownChecks = `.agents/skills/${name}/checks.ts`;
  const covered = coveredEntriesOf(text, repositoryRoot, name).filter(
    (entry) => entry !== ownChecks,
  );
  const models = runsOf(checks).flatMap((run) => (run.tool === "tlc" ? [run.model] : []));
  const modelFiles = [...new Set(models.map(dirname))].flatMap((folder) =>
    globSync(`${folder}/*`, { cwd: repositoryRoot }).filter(isModelFile),
  );
  const kernels = checks.breaks
    .flatMap(({ edits }) => edits.map(({ file }) => file))
    .filter((file) => (kernelModules as readonly string[]).includes(file));
  const uncovered = (file: string) => !covered.some((entry) => coversPath(entry, file));
  return [
    ...[...new Set(modelFiles)]
      .filter(uncovered)
      .map(
        (file) =>
          `${where}: no covered-code entry covers ${file}, a model file beside a model its checks.ts runs TLC on.`,
      ),
    ...[...new Set(kernels)]
      .filter(uncovered)
      .map(
        (file) =>
          `${where}: no covered-code entry covers ${file}, one of kernelModules that a break of its checks.ts edits.`,
      ),
  ];
}

const accordionChecks: SkillChecks = {
  run: [{ tool: "tlc", model: "formal/accordion/Accordion.tla" }],
  breaks: [
    {
      name: "fixture",
      why: "fixture",
      edits: [{ file: "packages/core/src/roving-step.ts", replace: "old", with: "new" }],
      steps: [
        {
          run: { tool: "vitest", files: ["tests/formal-differential.test.ts"] },
          expect: { fail: [{ file: "tests/formal-differential.test.ts" }] },
        },
      ],
    },
  ],
};

const coveredTable = (header: string, ...rows: string[]) =>
  [
    `| ${header} | What this skill checks |`,
    "| --- | --- |",
    ...rows.map((row) => `| ${row} | Why. |`),
  ].join("\n");

test.each([
  [
    "leaves out the folder of the model its checks run",
    coveredTable(coveredCodeHeader, "`packages/core/src/roving-step.ts`: `stepPastDisabled`"),
    "no covered-code entry covers formal/accordion/Accordion.tla",
  ],
  [
    "leaves out the kernel a break edits",
    coveredTable(coveredCodeHeader, "`formal/accordion`"),
    "no covered-code entry covers packages/core/src/roving-step.ts, one of kernelModules",
  ],
])(
  "the checked-code rule fails a skill that %s",
  { tags: ["rule:check-skill-covers-checked-code"] },
  (_, text, said) => {
    expect(
      checkedCodeProblems(`${formalSkillPrefix}fixture`, text, accordionChecks).join("\n"),
    ).toContain(said);
  },
);

test(
  "every check skill's covered-code table covers more than its checks.ts, the model files beside every model its checks run TLC on and every kernel module a break edits, so a change to them selects the skill",
  { tags: ["rule:check-skill-covers-checked-code"] },
  async () => {
    expect(
      checkedCodeProblems(
        `${formalSkillPrefix}fixture`,
        coveredTable(
          coveredCodeHeader,
          "`packages/core/src/roving-step.ts`: `stepPastDisabled`",
          "`formal/accordion`",
        ),
        accordionChecks,
      ),
    ).toEqual([]);
    const violations = (await checksOfEverySkill()).flatMap(([name, checks]) =>
      checkedCodeProblems(name, skillText(name), checks),
    );

    expect(violations).toEqual([]);
  },
);

test("no project-owned skill copies a version from the catalog", () => {
  const versions = Object.entries(pnpmSettings().catalog)
    .filter(([, version]) => !version.includes(":"))
    .map(([name, version]): [string, string] => [name, version.replace(versionPrefix, "")]);
  const violations = projectSkillDocuments().flatMap(({ path, text }) =>
    versions
      .filter(([, version]) => text.includes(version))
      .map(
        ([dependency, version]) =>
          `${path}: it copies ${version}, the version of ${dependency}. Point at the catalog in ${workspaceFile} instead, so an upgrade changes one line.`,
      ),
  );

  expect(versions.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test("every check in the repository runs through vp run verify, and every workflow but ci.yml that runs it, whose verify job tests/ci-verify-jobs.test.ts holds, installs every browser engine and gives it the private-term list", () => {
  const verify = rootManifest().scripts?.verify ?? "";

  expect(verify.split(" && ")).toEqual([
    "vp run check:lockfile",
    "vp check --deny-warnings",
    "vp run lint:solid",
    "vp run check:private-terms",
    "vp run check:fallow",
    "vp run build:packages",
    "OSECHI_PACKAGES_BUILT=production vp test",
    "vp run e2e:run",
    "vp run e2e:dev",
    "vp run e2e:agents",
    "vp run e2e:storybook",
    "vp run e2e:stylex",
  ]);
  const everyEngine = `playwright install --with-deps ${engineNames.join(" ")}`;
  for (const file of workflowFiles.filter((file) => file !== ".github/workflows/ci.yml")) {
    const workflow = read(file);
    const installs = workflow.split("\n").filter((line) => line.includes("playwright install"));
    if (/vp run verify/.test(workflow)) {
      expect(installs.length, `${file} installs the browser engines`).toBeGreaterThan(0);
      expect(workflow, `${file} gives verify the private-term list`).toMatch(
        verifyWithPrivateTerms,
      );
    }
    const runsInOneEngine =
      /vp run test:mutation/.test(workflow) && !/vp run verify/.test(workflow);
    for (const line of runsInOneEngine ? [] : installs) {
      expect(line, `${file} installs every browser engine, as verify needs`).toContain(everyEngine);
    }
  }
  expect(read("AGENTS.md")).toContain("`vp run verify`");
});

const verifyMoments = [
  { moment: "before each commit", hook: "pre-commit" },
  { moment: "before each merge commit", hook: "pre-merge-commit" },
  { moment: "before each push", hook: "pre-push" },
] as const;

function verifyMomentProblems(agents: string): string[] {
  const aboutVerify = agents
    .split("\n\n")
    .filter((paragraph) => paragraph.includes("`vp run verify`"));
  return verifyMoments
    .filter(({ moment }) => aboutVerify.some((paragraph) => paragraph.includes(moment)))
    .filter(({ hook }) => {
      const file = join(repositoryRoot, ".vite-hooks", hook);
      return !existsSync(file) || !readFileSync(file, "utf8").includes("vp run verify");
    })
    .map(
      ({ moment, hook }) =>
        `AGENTS.md says \`vp run verify\` runs ${moment}, but no ${hook} hook in .vite-hooks runs it.`,
    );
}

test("AGENTS.md says vp run verify runs before a commit, a merge commit or a push only when a hook in .vite-hooks runs it then", () => {
  expect(verifyMomentProblems(read("AGENTS.md"))).toEqual([]);
});

test("the introduction AGENTS.md had, which said vp run verify runs before each commit and merge commit, is refused", () => {
  const pastIntroduction =
    "# AGENTS.md\n\nEvery row names its level and the check that holds it. Run all of them with `vp run verify`. The same command runs before each commit, before each merge commit and in CI.\n";

  expect(verifyMomentProblems(pastIntroduction)).toEqual([
    "AGENTS.md says `vp run verify` runs before each commit, but no pre-commit hook in .vite-hooks runs it.",
    "AGENTS.md says `vp run verify` runs before each merge commit, but no pre-merge-commit hook in .vite-hooks runs it.",
  ]);
});

test(
  "the process that runs the global setups and starts the test workers has no GIT_ variable, and a child that a test worker starts with the environment it inherits sees none, so a hook's GIT_DIR cannot point its git at this repository",
  { tags: ["rule:process-runs-node-project"] },
  () => {
    const inherited = spawnSync("sh", ["-c", "env"], { encoding: "utf8" })
      .stdout.split("\n")
      .filter((line) => line.startsWith("GIT_"))
      .map((line) => line.slice(0, line.indexOf("=")));

    expect(inherited).toEqual([]);
  },
);
