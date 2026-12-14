import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";
import type { Run, SkillChecks } from "#/scripts/skill-checks.ts";
import { narrowedProjects, type ProjectScope } from "#/scripts/vitest-projects.ts";
import {
  defaultExecute,
  projectScopesIn,
  projectsOfVitestRun,
  seedTaskCache,
  withNarrowedProjects,
} from "#/scripts/worktree-run.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";

const scopes: readonly ProjectScope[] = [
  { name: "rules", root: "/r", include: ["tests/rules/**"], exclude: [] },
  { name: "node", root: "/r", include: ["tests/**"], exclude: [] },
  { name: "spec", root: "/r/packages/core", include: ["tests/**"], exclude: [] },
];
const listing: Record<string, readonly string[]> = {
  rules: ["tests/rules/a.test.ts"],
  node: ["tests/b.test.ts", "tests/project-order.test.ts"],
  spec: ["tests/Spec.browser.test.ts"],
};
const textOf = (_scope: ProjectScope, file: string) =>
  file.includes("project-order") ? "inject('runSettingsOfEachProject')" : "";
const narrow = (files: readonly string[]) =>
  narrowedProjects({ files, scopes, testFilesOf: ({ name }) => listing[name] ?? [], textOf });

test(
  "a Vitest run is narrowed to the projects whose files match its filters, in any letter case, and to none when a filter matches nothing or a matched file reads every project",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    expect(narrow(["tests/b.test.ts"])).toEqual(["node"]);
    expect(narrow(["TESTS/B.test.ts", "tests/rules/a.test.ts"])?.sort()).toEqual(["node", "rules"]);
    expect(narrow(["packages/core/tests/Spec"])).toEqual(["spec"]);
    expect(narrow(["tests/b.test.ts", "tests/missing.test.ts"])).toBeUndefined();
    expect(narrow(["tests/project-order.test.ts"])).toBeUndefined();
    expect(narrow([])).toBeUndefined();
  },
);

test(
  "the narrowing lists the files of each project once however many filters a run has",
  { tags: ["rule:skill-checks-data-runner"] },
  () => {
    const listed: string[] = [];
    narrowedProjects({
      files: ["tests/b.test.ts", "tests/rules/a.test.ts", "tests/Spec"],
      scopes,
      testFilesOf: ({ name }) => {
        listed.push(name);
        return listing[name] ?? [];
      },
      textOf,
    });
    expect(listed.toSorted()).toEqual(["node", "rules", "spec"]);
  },
);

function vitestRunsOf(checks: SkillChecks): Extract<Run, { tool: "vitest" }>[] {
  return [
    ...checks.run,
    ...checks.breaks.flatMap(({ steps }) => steps.map(({ run }) => run)),
  ].filter(
    (run): run is Extract<Run, { tool: "vitest" }> =>
      run.tool === "vitest" && run.projects === undefined,
  );
}

test(
  "every Vitest run of a check skill that the runner narrows holds exactly the projects that Vitest lists for its files",
  { tags: ["rule:skill-checks-data-runner"], timeout: 180_000 },
  async () => {
    const listed = spawnSync(installedVp, ["test", "list", "--filesOnly", "--json"], {
      cwd: repositoryRoot,
      encoding: "utf8",
      env: { ...withoutTestRunnerVariables(), OSECHI_PACKAGES_BUILT: "production" },
      maxBuffer: 64 * 1024 * 1024,
    });
    expect(listed.status, listed.stderr).toBe(0);
    const files: { file: string; projectName: string }[] = JSON.parse(listed.stdout);
    const skills = join(repositoryRoot, ".agents/skills");
    const repositoryScopes = projectScopesIn(repositoryRoot);
    expect(repositoryScopes).toBeDefined();
    let narrowed = 0;
    let runs = 0;
    for (const skill of readdirSync(skills).sort()) {
      const module = join(skills, skill, "checks.ts");
      if (!existsSync(module)) continue;
      const loaded: { default: SkillChecks } = await import(pathToFileURL(module).href);
      for (const run of vitestRunsOf(loaded.default)) {
        runs += 1;
        const projects = projectsOfVitestRun(run.files, repositoryRoot, repositoryScopes);
        if (projects === undefined) continue;
        narrowed += 1;
        const wanted = new Set(
          files
            .filter(({ file }) =>
              run.files.some((path) => file.toLowerCase().includes(path.toLowerCase())),
            )
            .map(({ projectName }) => projectName.replace(/ \(.*\)$/, "")),
        );
        expect([...projects].sort(), `${skill}: ${run.files.join(", ")}`).toEqual(
          [...wanted].sort(),
        );
      }
    }
    expect(narrowed).toBeGreaterThan(runs / 2);
  },
);

test(
  "a narrowed Vitest run gives vp the projects of the worktree's own configuration, and a run that names none or cannot be narrowed gives none",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    const fakeVp = `#!/bin/sh
for arg do printf '%s\\n' "$arg"; done > "$OSECHI_FAKE_VP_ARGS"
printf '[]' > "$OSECHI_OBSERVED_TESTS"
`;
    await inTemporaryTree(
      {
        "package.json": '{"type":"module","imports":{"#/*":"./*"}}',
        "vite.config.ts": `export default { test: { projects: [
  { test: { name: "alpha", include: ["tests/a/**/*.test.ts"] } },
  { test: { name: "beta", include: ["tests/b/**/*.test.ts"] } },
] } };\n`,
        "tests/a/one.test.ts": "\n",
        "tests/b/two.test.ts": "\n",
        "node_modules/.bin/vp": fakeVp,
      },
      async (root) => {
        for (const script of ["vitest-project-scopes.ts", "vitest-projects.ts"]) {
          mkdirSync(join(root, "scripts"), { recursive: true });
          cpSync(join(repositoryRoot, "scripts", script), join(root, "scripts", script));
        }
        chmodSync(join(root, "node_modules/.bin/vp"), 0o755);
        const argsFile = join(root, "vp-args.txt");
        const argsOf = async (run: Run, narrowProjects: boolean) => {
          const given = narrowProjects ? withNarrowedProjects(run, root) : run;
          await defaultExecute(given, root, { OSECHI_FAKE_VP_ARGS: argsFile });
          return readFileSync(argsFile, "utf8").split("\n");
        };

        const narrowedArgs = await argsOf({ tool: "vitest", files: ["tests/b/two.test.ts"] }, true);
        expect(
          narrowedArgs.slice(
            narrowedArgs.indexOf("--project"),
            narrowedArgs.indexOf("--project") + 2,
          ),
        ).toEqual(["--project", "beta"]);
        expect(
          await argsOf({ tool: "vitest", files: ["tests/b/two.test.ts"] }, false),
        ).not.toContain("--project");
        expect(
          await argsOf({ tool: "vitest", files: ["tests/elsewhere.test.ts"] }, true),
        ).not.toContain("--project");
        const named = await argsOf(
          { tool: "vitest", files: ["tests/b/two.test.ts"], projects: ["alpha"] },
          true,
        );
        expect(named.filter((arg) => arg === "--project")).toHaveLength(1);
        expect(named).toContain("alpha");
      },
    );
  },
);

test(
  "a worktree gets a private copy of the checkout's task cache, so a build written in one worktree is never read from, or deleted under, another",
  { tags: ["rule:skill-checks-data-runner"] },
  async () => {
    await inTemporaryTree(
      {
        "main/node_modules/.vite/task-cache/entry": "built\n",
        "wt/node_modules/.keep": "",
        "other/node_modules/.keep": "",
        "bare/wt/node_modules/.keep": "",
      },
      (root) => {
        const main = join(root, "main");
        const cacheOf = (worktree: string, file: string) =>
          join(worktree, "node_modules/.vite/task-cache", file);
        seedTaskCache(main, join(root, "wt"));
        seedTaskCache(main, join(root, "other"));
        expect(readFileSync(cacheOf(join(root, "wt"), "entry"), "utf8")).toBe("built\n");

        writeFileSync(cacheOf(join(root, "wt"), "entry"), "replaced\n");
        writeFileSync(cacheOf(join(root, "wt"), "later"), "later\n");
        expect(readFileSync(cacheOf(join(root, "other"), "entry"), "utf8")).toBe("built\n");
        expect(existsSync(cacheOf(join(root, "other"), "later"))).toBe(false);
        expect(readFileSync(join(main, "node_modules/.vite/task-cache/entry"), "utf8")).toBe(
          "built\n",
        );

        seedTaskCache(join(root, "bare"), join(root, "bare/wt"));
        expect(existsSync(join(root, "bare/wt/node_modules/.vite"))).toBe(false);
      },
    );
  },
);
