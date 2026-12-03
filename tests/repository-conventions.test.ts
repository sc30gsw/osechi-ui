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
import { isModelFile } from "#/scripts/formal-verification.ts";
import {
  buildOutputs,
  confirmationOf,
  confirmedCommit,
  coveredCellsOf,
  coveredPathsOf,
  coversPath,
  diffPathsOf,
  formalSkillPrefix,
  ignoredByGit,
  namedPathIsThere,
  skillDocuments,
  verificationSkillKind,
  verificationSkillPrefix,
} from "#/scripts/verification-skills.ts";
import { nodeTestFiles } from "#/tests/support/project-setups.ts";
import { tableLinesOf, uncompactRowsOf } from "#/scripts/rules-table.ts";
import { parseMarkdown } from "#/scripts/markdown.ts";
import { validateChecks, type Run, type SkillChecks } from "#/scripts/skill-checks.ts";
import { repositoryTree } from "#/scripts/run-skill-checks.ts";

const skillsDirectory = join(repositoryRoot, ".agents/skills");
const linkedSkillsDirectory = join(repositoryRoot, ".claude/skills");
const agentsDirectory = join(repositoryRoot, ".claude/agents");
const e2eRunCommand = "vp run e2e run";
const verifyWithPrivateTerms =
  /- run: vp run verify\n\s+env:\n\s+SOLIX_PRIVATE_TERMS: \$\{\{ secrets\.SOLIX_PRIVATE_TERMS \}\}$/m;
const backticked = /`([^`]+)`/g;
const checkoutSteps = /- uses: actions\/checkout@/g;
const fullHistory = /^\s+fetch-depth: 0$/gm;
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

function read(path: string): string {
  return readFileSync(join(repositoryRoot, path), "utf8");
}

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
const trailingMarks = /[:.,;…]+$/;
const pathSuffix = /(?::\d+(?:[-:]\d+)?|:[A-Za-z_$][\w$.]*|#[\w-]+)$/;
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
  const named = [...text.matchAll(inBackticks)].map(([, token]) =>
    token.replace(trailingMarks, "").replace(pathSuffix, ""),
  );
  return [...new Set(named)].filter(
    (path) =>
      topLevelFolders.some((folder) => path.startsWith(folder)) &&
      !notOnePath.test(path) &&
      !exists(path),
  );
}

function existsInTheRepository(path: string): boolean {
  return existsSync(join(repositoryRoot, path));
}

test("a path a skill or a rule names is checked when it starts with a folder git tracks at the top of the repository, after its line number, symbol or anchor, and a glob or a placeholder is no path", () => {
  const topLevelFolders = ["apps/", "packages/", "tests/"];
  const text = [
    "`tests/support/model.ts`, `apps/x/README.md`.",
    "`packages/a/src/b.ts:12`, `packages/a/src/b.ts:12-20`, `packages/a/src/b.ts:3:4`,",
    "`packages/a/src/b.ts#L10`, `packages/a/src/b.ts#L10-L20`, `packages/a/src/b.ts:` and `packages/a/src/b.ts...`;",
    "`packages/a/src/b.ts:declarable`, `packages/a/src/b.ts#usage`;",
    "`packages/*/src`, `tests/<file>.test.ts`, `packages/a/src/{a,b}.ts`, `tests/[name].ts`, `tests/$file.ts`;",
    "`docs/x.md` is under no tracked folder, and `vite.config.ts` and `preview.ts` are under no folder.",
  ].join("\n");
  const exists = (path: string) => path === "packages/a/src/b.ts";

  expect(missingPathsOf(text, topLevelFolders, exists)).toEqual([
    "tests/support/model.ts",
    "apps/x/README.md",
  ]);
});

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

test("every path a project-owned skill names in any of its documents in backticks under a folder git tracks at the top of the repository exists, or lies in a build output the repository declares, so a step cannot name a file that moved or is gone", () => {
  const copied = copiedOutsideSkills();
  const projectOwned = skillNames.filter((name) => !copied.includes(name));
  const topLevelFolders = trackedTopLevelFolders();
  const isThere = namedPathIsThere(repositoryRoot, buildOutputs);
  const violations = projectOwned.flatMap((name) =>
    skillDocuments(join(skillsDirectory, name)).flatMap(({ path: document, text }) =>
      missingPathsOf(text, topLevelFolders, isThere).map(
        (path) => `${document}: ${path} does not exist. Point at its new path.`,
      ),
    ),
  );

  expect(projectOwned.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

const pathsTheTableForbids = [".claude/commands", ".claude/hooks"];

test(
  "every path under a folder git tracks at the top of the repository that the rules table in AGENTS.md names exists, but for the paths it forbids, which it names and which do not exist",
  { tags: ["rule:path-document-project-owned"] },
  () => {
    const rows = tableLinesOf(read("AGENTS.md"));
    const table = rows.map(({ text }) => text).join("\n");
    const missing = missingPathsOf(
      table,
      trackedTopLevelFolders(),
      namedPathIsThere(repositoryRoot, buildOutputs),
    );
    const violations = [
      ...missing
        .filter((path) => !pathsTheTableForbids.includes(path))
        .map((path) => `AGENTS.md: the table names ${path}, which does not exist.`),
      ...pathsTheTableForbids
        .filter((path) => !table.includes(`\`${path}\``) || existsInTheRepository(path))
        .map(
          (path) =>
            `${path}: pathsTheTableForbids holds it, so the table must name it and it must not exist.`,
        ),
    ];

    expect(rows.length).toBeGreaterThan(3);
    expect(violations).toEqual([]);
  },
);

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
  return (
    run.tool === "tla-ts" ||
    ((run.tool === "vitest" || run.tool === "e2e") && run.files.some((file) => isModelFile(file)))
  );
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
      `${where}: a ${formalSkillPrefix}* skill's checks.ts runs no model file and no tla-ts model. Run one, or name the skill ${verificationSkillPrefix}*.`,
    );
  }
  if (confirmedCommit.test(text) && !name.startsWith(verificationSkillPrefix)) {
    problems.push(
      `${where}: it records the commit it was last confirmed against, so it is a verification skill. Name it ${verificationSkillPrefix}*, or ${formalSkillPrefix}* if it runs tla-ts.`,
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
  const model = { tool: "tla-ts", model: "formal/tabs/roving-list.model.ts" } as const;
  const vitest = { tool: "vitest", files: ["packages/core/tests/tabs.test.ts"] } as const;
  expect(formalNamingProblems(plain, "", checksWithRuns([model])).join("\n")).toContain(
    `name it ${formal}`,
  );
  expect(formalNamingProblems(formal, "", checksWithRuns([vitest])).join("\n")).toContain(
    "runs no model file",
  );
  expect(formalNamingProblems(formal, "", checksWithRuns([model]))).toEqual([]);
  expect(formalNamingProblems(plain, "", checksWithBreakRun(model)).join("\n")).toContain(
    `name it ${formal}`,
  );
  expect(
    formalNamingProblems(
      "tabs-check",
      "Last confirmed against commit `0123abc`.\n",
      checksWithRuns([]),
    ).join("\n"),
  ).toContain(`Name it ${verificationSkillPrefix}*`);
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
  `a skill whose typed check runs a model file or tla-ts is named ${formalSkillPrefix}*, and every other verification skill is named ${verificationSkillPrefix}*`,
  { tags: ["rule:skill-check-runs-tla-ts"] },
  async () => {
    const violations = (await checksOfEverySkill()).flatMap(([name, checks]) =>
      formalNamingProblems(name, skillText(name), checks),
    );

    expect(violations).toEqual([]);
  },
);

test.each([
  "packages/core/tests/tabs.model.test.ts",
  "packages/core/tests/tabs.model.test.tsx",
  "tests/tabs.model.test.ts",
  "tests/tabs.model.test.tsx",
])(
  "a model test that tla-ts checks through Vitest, such as %s, is both a model file and a file the node project runs",
  (modelTest) => {
    expect(isModelFile(modelTest)).toBe(true);
    expect(nodeTestFiles.some((pattern) => matchesGlob(modelTest, pattern))).toBe(true);
    expect(
      nodeTestFiles.some((pattern) => matchesGlob("packages/core/tests/tabs.model.ts", pattern)),
    ).toBe(false);
  },
);

test("every check skill says which commit it was last confirmed against", () => {
  const violations = checkSkillNames
    .filter(
      (name) =>
        !/Last confirmed against commit `[0-9a-f]{7,40}`/.test(
          readFileSync(join(skillsDirectory, name, "SKILL.md"), "utf8"),
        ),
    )
    .map(
      (name) => `.agents/skills/${name}/SKILL.md: add "Last confirmed against commit \`<hash>\`."`,
    );

  expect(violations).toEqual([]);
});

function diffFromAnotherCommit(name: string, text: string): string[] {
  const confirmation = confirmationOf(name, text);
  if (confirmation === undefined) return [];
  const { commit, diffCommit } = confirmation;
  return diffCommit === undefined || diffCommit === commit
    ? []
    : [
        `.agents/skills/${name}/SKILL.md: it was last confirmed against ${commit}, but its git diff line starts from ${diffCommit}. Start the diff from ${commit}, so it shows what changed since the confirmation.`,
      ];
}

test("every check skill's git diff line starts from the commit it was last confirmed against", () => {
  expect(
    checkSkillNames.flatMap((name) =>
      diffFromAnotherCommit(name, readFileSync(join(skillsDirectory, name, "SKILL.md"), "utf8")),
    ),
  ).toEqual([]);
});

test("the git diff rule refuses a diff from another commit and allows one from the confirmed commit", () => {
  const confirmedAt = (since: string) =>
    `Last confirmed against commit \`4010bb6\`. Run \`git diff ${since} -- apps/storybook/src\`.`;

  expect(diffFromAnotherCommit("verify-x", confirmedAt("419e3d6"))).toHaveLength(1);
  expect(diffFromAnotherCommit("verify-x", confirmedAt("4010bb6"))).toEqual([]);
});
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
  "a typed Vitest run sets SOLIX_PROPERTY_SEED exactly when one of its files runs a generated property",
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
const fence = /^\s*```/;
const commandSeparator = /&&|\|\||;|\|/;
const leadingAssignments = /^(?:[A-Z][A-Z0-9_]*=\S*\s+)*/;
const bareE2eCommand = /^(?:(?:npx|bunx)\s+(?:--yes\s+)?|pnpm\s+(?:exec\s+|dlx\s+)?)?e2e\s+\S/;

function codeOf(text: string): string[] {
  let fenced = false;
  return text.split("\n").flatMap((line) => {
    if (fence.test(line)) {
      fenced = !fenced;
      return [];
    }
    return fenced ? [line] : [...line.matchAll(inlineCode)].map(([, code]) => code);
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
  "no code file names an owner decision by its number, so a failure message gives its reason and the number stays in AGENTS.md, but the spec entries that record the decision they follow",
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

test("every file a check skill covers sits in one covered-code cell of its tables, so a change to it is described in one place", () => {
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
});

test("every path a check skill tells you to diff is in its covered-code table, and every path in the table is in the diff", () => {
  const violations = checkSkillNames.flatMap((name) => {
    const text = skillText(name);
    const listed = diffPathsOf(text);
    if (listed.length === 0) return [];
    const covered = coveredPathsOf(text);
    return [
      ...covered
        .filter((path) => !listed.some((entry) => coversPath(entry, path)))
        .map(
          (path) =>
            `.agents/skills/${name}/SKILL.md: the table covers ${path}, which the git diff command leaves out.`,
        ),
      ...listed
        .filter((entry) => !covered.some((path) => coversPath(entry, path)))
        .map(
          (entry) =>
            `.agents/skills/${name}/SKILL.md: the git diff command names ${entry}, which no row of the table covers.`,
        ),
    ];
  });

  expect(violations).toEqual([]);
});

function gitStatus(directory: string, args: readonly string[]): number | null {
  return spawnSync("git", args, { cwd: directory, stdio: "ignore" }).status;
}

function ancestryOf(
  commit: string,
  directory: string = repositoryRoot,
): "ancestor" | "not an ancestor" | "unknown" {
  const merging = gitStatus(directory, ["rev-parse", "--verify", "--quiet", "MERGE_HEAD"]) === 0;
  const statuses = (merging ? ["HEAD", "MERGE_HEAD"] : ["HEAD"]).map((head) =>
    gitStatus(directory, ["merge-base", "--is-ancestor", commit, head]),
  );
  if (statuses.includes(0)) return "ancestor";
  return statuses.every((status) => status === 1) ? "not an ancestor" : "unknown";
}

test("while a merge is being committed, a commit that HEAD or the merged commit contains counts as one HEAD contains, and one only the merged commit contains stops counting once the merge is aborted", async () => {
  await inTemporaryTree({ "file.txt": "base\n" }, (root) => {
    const probe = (...args: string[]) => gitInScratchRepository(root, args).trim();
    probe("init", "--quiet", "--initial-branch=main");
    probe("add", "file.txt");
    probe("commit", "--quiet", "--message=base");
    probe("switch", "--quiet", "--create", "incoming");
    writeFileSync(join(root, "incoming.txt"), "incoming\n");
    probe("add", "incoming.txt");
    probe("commit", "--quiet", "--message=incoming");
    const incoming = probe("rev-parse", "HEAD");
    probe("switch", "--quiet", "main");
    writeFileSync(join(root, "file.txt"), "main\n");
    probe("commit", "--quiet", "--all", "--message=main");
    const own = probe("rev-parse", "HEAD");

    expect(ancestryOf(incoming, root)).toBe("not an ancestor");
    probe("merge", "--quiet", "--no-commit", "--no-ff", "incoming");
    expect(ancestryOf(incoming, root)).toBe("ancestor");
    expect(ancestryOf(own, root)).toBe("ancestor");
    probe("merge", "--abort");
    expect(ancestryOf(incoming, root)).toBe("not an ancestor");
  });
});

test(
  "every check skill was last confirmed against a commit that HEAD contains, or, while a merge is being committed, that the merged commit contains, and CI checks out the history to tell",
  { tags: ["rule:skills-agents-table-stay"] },
  () => {
    const violations = checkSkillNames.flatMap((name) => {
      const commit = confirmedCommit.exec(skillText(name))?.[1];
      if (commit === undefined) return [];
      const ancestry = ancestryOf(commit);
      if (ancestry === "ancestor") return [];
      return [
        ancestry === "unknown"
          ? `.agents/skills/${name}/SKILL.md: it was last confirmed against ${commit}, which this clone does not hold. Name a commit of this branch.`
          : `.agents/skills/${name}/SKILL.md: it was last confirmed against ${commit}, which neither HEAD nor, during a merge, the merged commit contains. Confirm the skill against a commit of this branch and name that one.`,
      ];
    });
    const shallow = workflowFiles
      .filter((file) => {
        const text = read(file);
        return (text.match(fullHistory) ?? []).length < (text.match(checkoutSteps) ?? []).length;
      })
      .map(
        (file) =>
          `${file}: give every actions/checkout step \`fetch-depth: 0\`, so the tests can tell whether a skill's commit is in the history.`,
      );

    expect([...violations, ...shallow]).toEqual([]);
  },
);

test("no project-owned skill copies a version from the catalog", () => {
  const copied = copiedOutsideSkills();
  const versions = Object.entries(pnpmSettings().catalog)
    .filter(([, version]) => !version.includes(":"))
    .map(([name, version]): [string, string] => [name, version.replace(versionPrefix, "")]);
  const violations = skillNames
    .filter((name) => !copied.includes(name))
    .flatMap((name) =>
      skillDocuments(join(skillsDirectory, name)).flatMap(({ path, text }) =>
        versions
          .filter(([, version]) => text.includes(version))
          .map(
            ([dependency, version]) =>
              `${path}: it copies ${version}, the version of ${dependency}. Point at the catalog in ${workspaceFile} instead, so an upgrade changes one line.`,
          ),
      ),
    );

  expect(versions.length).toBeGreaterThan(0);
  expect(violations).toEqual([]);
});

test(
  "every row of the rules table in AGENTS.md is compact, so a rule edit changes one line",
  { tags: ["rule:row-table-compact-one"] },
  () => {
    const padded = uncompactRowsOf(read("AGENTS.md"), "AGENTS.md");

    expect(
      padded,
      "Write each row as `| Id | Rule | Level | Enforced by |`, with one space on each side of every |. Compact rows keep each rule edit to one line.",
    ).toEqual([]);
  },
);

test("every check in the repository runs through vp run verify, and every workflow but ci.yml that runs it, whose verify job tests/ci-workflow.test.ts holds, installs every browser engine and gives it the private-term list", () => {
  const verify = rootManifest().scripts?.verify ?? "";

  expect(verify.split(" && ")).toEqual([
    "vp run check:lockfile",
    "vp check --deny-warnings",
    "vp run lint:solid",
    "vp run check:private-terms",
    "vp run build:packages",
    "SOLIX_PACKAGES_BUILT=production vp test",
    "vp run e2e run",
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
    for (const line of installs) {
      expect(line, `${file} installs every browser engine, as verify needs`).toContain(everyEngine);
    }
  }
  expect(read("AGENTS.md")).toContain("`vp run verify`");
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
