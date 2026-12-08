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
      19, 24, 28, 33, 40, 44, 46, 48, 51, 52, 53, 56,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a component that gives a prop to createSignal, createStore or createOptimistic is found, and a function seed, an untracked read, a primitive and a plain function are not",
  { tags: ["rule:no-prop-seeded-state"] },
  async () => {
    const rule = "no-prop-seeded-state";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      5, 6, 7, 8, 9, 14, 19, 20,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a browser global read in a component body, at module scope or in a static field is found, and a typeof in an expression or a type, a handler, an effect function, onSettled, a binding of that name and a lower-case function are not",
  { tags: ["rule:no-browser-global-in-render"] },
  async () => {
    const rule = "no-browser-global-in-render";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      3, 4, 7, 8, 9, 10, 14, 17, 20, 23,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a setter called in a component body is found, through a namespace, a let and createOptimistic, and a handler, an effect, onSettled, a function that is no setter and a lower-case function are not",
  { tags: ["rule:no-signal-write-in-component-body"] },
  async () => {
    const rule = "no-signal-write-in-component-body";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([7, 8, 9, 15, 22, 23]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a module augmentation of solid-js or one of its subpaths is found, and one of another module, a namespace and a global are not",
  { tags: ["rule:no-augment-solid-js"] },
  async () => {
    const rule = "no-augment-solid-js";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([3, 9]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "the repository's lint configuration refuses Math.random, Date.now, performance.now and crypto.randomUUID in packages/*/src and apps/*/src, keeps its fast-check rule there, and leaves tests and scripts alone",
  { tags: ["rule:no-nondeterminism-in-source"] },
  async () => {
    const clock = [
      "export const first = Math.random();",
      "export const second = Date.now();",
      "export const third = performance.now();",
      "export const fourth = crypto.randomUUID();",
      "",
    ].join("\n");
    const property =
      'import * as fc from "fast-check";\nfc.assert(fc.property(fc.nat(), () => true));\n';
    const tree = {
      "package.json": JSON.stringify({ name: "solix-lint-clock", type: "module" }),
      "vite.config.ts": `export default { lint: ${JSON.stringify(config.lint)} };\n`,
      "packages/any/src/clock.ts": clock,
      "apps/any/src/clock.ts": clock,
      "packages/any/src/property.ts": property,
      "packages/any/tests/clock.ts": clock,
      "scripts/clock.ts": clock,
    };
    const found = await inTemporaryTree(tree, (root) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
      return report(
        root,
        Object.keys(tree).filter((file) => !file.endsWith(".json")),
      );
    });
    const restricted = found.filter(({ code }) => code === "eslint(no-restricted-properties)");
    const perFile = Object.groupBy(restricted, ({ filename }) => filename);
    expect(
      Object.fromEntries(Object.entries(perFile).map(([name, list]) => [name, list?.length])),
    ).toEqual({
      "apps/any/src/clock.ts": 4,
      "packages/any/src/clock.ts": 4,
      "packages/any/src/property.ts": 1,
    });
  },
);

test(
  "the repository's lint configuration runs the seven solix rules over packages/*/src and apps/*/src, and over no test",
  {
    tags: [
      "rule:no-module-scope-state",
      "rule:no-effect-writes-signal",
      "rule:no-prop-seeded-state",
      "rule:no-browser-global-in-render",
      "rule:no-signal-write-in-component-body",
      "rule:no-augment-solid-js",
    ],
  },
  async () => {
    const reactive = fixture("no-module-scope-reactive.broken.txt");
    const writable = fixture("no-module-scope-let.broken.txt");
    const writing = fixture("no-effect-writes-signal.broken.txt");
    const seeded = fixture("no-prop-seeded-state.broken.txt");
    const browser = fixture("no-browser-global-in-render.broken.txt");
    const body = fixture("no-signal-write-in-component-body.broken.txt");
    const augment = fixture("no-augment-solid-js.broken.txt");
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
      "packages/any/src/browser.tsx": browser,
      "apps/any/src/main.tsx": browser,
      "apps/any/src/browser.tsx": browser,
      "apps/any/src/body.tsx": body,
      "packages/any/tests/body.tsx": body,
      "packages/any/src/augment.ts": augment,
      "packages/any/tests/augment.ts": augment,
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
      "apps/any/src/body.tsx",
      "apps/any/src/browser.tsx",
      "apps/any/src/nested/writable.ts",
      "apps/any/src/seeded.tsx",
      "packages/any/src/augment.ts",
      "packages/any/src/browser.tsx",
      "packages/any/src/reactive.tsx",
      "packages/any/src/writing.tsx",
    ]);
  },
);
