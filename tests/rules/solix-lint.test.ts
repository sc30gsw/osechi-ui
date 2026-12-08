import { spawnSync } from "node:child_process";
import { readFileSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import config from "#/vite.config.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

type Diagnostic = {
  readonly code: string;
  readonly filename: string;
  readonly labels?: readonly { readonly span: { readonly line: number } }[];
};

const pluginFile = join(repositoryRoot, "scripts/lint/solix.ts");

function fixture(name: string): string {
  return readFileSync(join(repositoryRoot, "tests/fixtures/solix-lint", name), "utf8");
}

function report(cwd: string, files: readonly string[]): Diagnostic[] {
  const run = spawnSync(installedVp, ["lint", "-f", "json", ...files], {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    env: withoutTestRunnerVariables(),
  });
  if (run.error) throw run.error;
  try {
    const read: { diagnostics?: Diagnostic[] } = JSON.parse(run.stdout);
    return read.diagnostics ?? [];
  } catch {
    throw new Error(`vp lint printed no readable report: ${run.stdout}${run.stderr}`);
  }
}

async function linesFoundIn(rule: string, source: string): Promise<number[]> {
  const lintConfig = {
    jsPlugins: [{ name: "solix", specifier: pluginFile }],
    categories: { correctness: "off" },
    rules: { [`solix/${rule}`]: "error" },
  };
  const tree = {
    "Component.tsx": source,
    "package.json": JSON.stringify({ name: "solix-lint-fixture", private: true }),
    ".oxlintrc.json": JSON.stringify(lintConfig),
  };
  return inTemporaryTree(tree, (root) => {
    const found = report(root, ["-c", ".oxlintrc.json", "Component.tsx"]);
    return found.flatMap(({ labels = [] }) => labels.map(({ span }) => span.line));
  });
}

test(
  "a reactive primitive that solid-js exports is found at module scope, through an alias, a namespace, a root or a static field, and not in a function, an instance field or from another module",
  { tags: ["rule:no-module-scope-state"] },
  async () => {
    const rule = "no-module-scope-reactive";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      4, 5, 6, 7, 8, 10, 14,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a module-level let that a function or an instance field reassigns is found, and a local, a shadowed name, a module-scope write and a static block are not",
  { tags: ["rule:no-module-scope-state"] },
  async () => {
    const rule = "no-module-scope-let";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([5, 10, 15]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a setter called in the function an effect runs, or given to the effect as that function, is found, through an alias or a namespace, and a write in a callback the effect registers or in onSettled is not",
  { tags: ["rule:no-effect-writes-signal"] },
  async () => {
    const rule = "no-effect-writes-signal";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      19, 24, 28, 33, 40, 44, 46, 48, 51, 52, 53, 56, 60,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a component that gives a prop to createSignal, createStore or createOptimistic is found, and a function seed, an untracked read, a type query of the props, a primitive and a plain function are not",
  { tags: ["rule:no-prop-seeded-state"] },
  async () => {
    const rule = "no-prop-seeded-state";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      5, 6, 7, 8, 9, 14, 19, 20, 25,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "the repository's lint configuration runs the four rules over packages/*/src and apps/*/src, and over no test",
  {
    tags: [
      "rule:no-module-scope-state",
      "rule:no-effect-writes-signal",
      "rule:no-prop-seeded-state",
    ],
  },
  async () => {
    const reactive = fixture("no-module-scope-reactive.broken.txt");
    const writable = fixture("no-module-scope-let.broken.txt");
    const writing = fixture("no-effect-writes-signal.broken.txt");
    const seeded = fixture("no-prop-seeded-state.broken.txt");
    const tree = {
      "package.json": JSON.stringify({ name: "solix-lint-wiring", type: "module" }),
      "vite.config.ts": `export default { lint: ${JSON.stringify(config.lint)} };\n`,
      "packages/any/src/reactive.tsx": reactive,
      "apps/any/src/nested/writable.ts": writable,
      "packages/any/tests/reactive.tsx": reactive,
      "packages/any/src/writing.tsx": writing,
      "apps/any/src/seeded.tsx": seeded,
      "packages/any/tests/writing.tsx": writing,
      "scripts/seeded.tsx": seeded,
      "scripts/writable.ts": writable,
    };
    const found = await inTemporaryTree(tree, (root) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
      return report(
        root,
        Object.keys(tree).filter((file) => !file.endsWith(".json")),
      );
    });
    const solix = found.filter(({ code }) => code.startsWith("solix("));
    expect([...new Set(solix.map(({ filename }) => filename))].toSorted()).toEqual([
      "apps/any/src/nested/writable.ts",
      "apps/any/src/seeded.tsx",
      "packages/any/src/reactive.tsx",
      "packages/any/src/writing.tsx",
    ]);
  },
);
