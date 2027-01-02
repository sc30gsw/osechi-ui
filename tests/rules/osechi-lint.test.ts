import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { installedVp, repositoryRoot } from "#/scripts/repository.ts";
import { waitingForTouch } from "#/scripts/lint/waiting-for-touch.ts";
import config from "#/vite.config.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { withoutTestRunnerVariables } from "#/tests/support/test-runner-environment.ts";

type Diagnostic = {
  readonly code: string;
  readonly filename: string;
  readonly labels?: readonly { readonly span: { readonly line: number } }[];
};

const pluginFile = join(repositoryRoot, "scripts/lint/osechi.ts");

function fixture(name: string): string {
  return readFileSync(join(repositoryRoot, "tests/fixtures/osechi-lint", name), "utf8");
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
    jsPlugins: [{ name: "osechi", specifier: pluginFile }],
    categories: { correctness: "off" },
    rules: { [`osechi/${rule}`]: "error" },
  };
  const tree = {
    "Component.tsx": source,
    "package.json": JSON.stringify({ name: "osechi-lint-fixture", private: true }),
    ".oxlintrc.json": JSON.stringify(lintConfig),
  };
  return inTemporaryTree(tree, (root) => {
    const found = report(root, ["-c", ".oxlintrc.json", "Component.tsx"]);
    return found.flatMap(({ labels = [] }) => labels.map(({ span }) => span.line));
  });
}

async function filesRefused(rule: string, files: readonly string[]): Promise<string[]> {
  const broken = fixture(`${rule}.broken.txt`);
  const tree = {
    "package.json": JSON.stringify({ name: "osechi-refused-files", type: "module" }),
    "vite.config.ts": `export default { lint: ${JSON.stringify(config.lint)} };\n`,
    ...Object.fromEntries(files.map((file) => [file, broken])),
  };
  const found = await inTemporaryTree(tree, (root) => {
    symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
    return report(root, files);
  });
  const refused = found.filter(({ code }) => code === `osechi(${rule})`);
  return [...new Set(refused.map(({ filename }) => filename))].toSorted();
}

const timedWait = "no-timed-wait";

test("a timer with a delay is found, through a variable, a window, a helper or another name, and one with no delay, a timer of the test's own and one moved by hand are not", async () => {
  expect(await linesFoundIn(timedWait, fixture(`${timedWait}.broken.txt`))).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8,
  ]);
  expect(await linesFoundIn(timedWait, fixture(`${timedWait}.clean.txt`))).toEqual([]);
});

test("a timer with a delay is refused in core's specs, browser tests and their helpers, and not in its server tests or another package", async () => {
  const files = [
    "packages/any/tests/timed.browser.test.ts",
    "packages/core/tests/streaming.test.tsx",
    "packages/core/spec/timed-helper.ts",
    "packages/core/tests/timed-helper.ts",
    "packages/core/tests/timed.browser.test.ts",
  ];
  expect(await filesRefused(timedWait, files)).toEqual(files.slice(2));
});

const clockWait = "no-clock-wait";

test("a wait that gives up after the default second is found, through waitFor, waitUntil and poll, and one that counts drawn frames or states its own limit is not", async () => {
  expect(await linesFoundIn(clockWait, fixture(`${clockWait}.broken.txt`))).toEqual([
    1, 2, 3, 4, 5,
  ]);
  expect(await linesFoundIn(clockWait, fixture(`${clockWait}.clean.txt`))).toEqual([]);
});

test("a wait that gives up after the default second is refused in core's specs", async () => {
  const files = ["packages/core/tests/waits.browser.test.ts", "packages/core/spec/waits.ts"];
  expect(await filesRefused(clockWait, files)).toEqual(files.slice(1));
});

const unroundedSize = "no-unrounded-size";

test("a size read from an element's box and compared exactly is found, as IconButton's test had it, through a variable, a helper of the file, a list or a loop, and one that is rounded, compared within a distance, compared with null or read through another file, and a position, are not", async () => {
  expect(await linesFoundIn(unroundedSize, fixture(`${unroundedSize}.broken.txt`))).toEqual([
    4, 6, 7, 8, 10, 11, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30, 32, 33, 35, 37, 38,
    39, 40, 41,
  ]);
  expect(await linesFoundIn(unroundedSize, fixture(`${unroundedSize}.clean.txt`))).toEqual([]);
});

test("a size compared exactly is refused in the playground's tests, whose page grows with each section, and not in a test that renders its component alone", async () => {
  const files = [
    "apps/playground/tests/sized.e2e.ts",
    "apps/playground/tests/support/sized.ts",
    "packages/core/tests/sized.browser.test.ts",
  ];
  expect(await filesRefused(unroundedSize, files)).toEqual(files.slice(0, 2));
});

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

type CompileDom = (
  source: string,
  options: { readonly filename: string; readonly generate: "dom" },
) => { readonly code: string };

function installedCompiler(): CompileDom {
  const plugin = realpathSync(
    join(repositoryRoot, "node_modules/@solidjs/vite-plugin/package.json"),
  );
  const compiler: { transform: CompileDom } = createRequire(plugin)("@solidjs/compiler");
  return compiler.transform;
}

const droppedRef = "no-dropped-component-ref";

test("a ref that the compiler drops from a component is found, and one that it passes on, one of an element and one in an array are not", async () => {
  expect(await linesFoundIn(droppedRef, fixture(`${droppedRef}.broken.txt`))).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 18, 20,
  ]);
  expect(await linesFoundIn(droppedRef, fixture(`${droppedRef}.clean.txt`))).toEqual([]);
});

test("the installed compiler still drops each ref that the rule finds and passes on each one it allows, or the rule and its fixtures change", () => {
  const compile = installedCompiler();
  const losesTheRef = (source: string) =>
    !/\bref\b/.test(compile(source, { filename: "Component.tsx", generate: "dom" }).code);
  const examples = (kind: string) =>
    fixture(`${droppedRef}.${kind}.txt`)
      .split(/^(?=export )/m)
      .filter((example) => example.includes(" ref="));
  expect(examples("broken").filter((example) => !losesTheRef(example))).toEqual([]);
  expect(
    examples("clean").filter((example) => losesTheRef(example) && !example.includes("<div")),
  ).toEqual([]);
});

test(
  "a JSX element or fragment at module scope, inside an object literal or in a static class field is found, and JSX inside a function or instance field is not",
  { tags: ["rule:no-module-scope-jsx"] },
  async () => {
    const rule = "no-module-scope-jsx";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([1, 2, 5, 12, 18]);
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
  "a comparator written in place that reads a field of what it compares is found on a memo and on a signal or a guess that is derived, and a named one, an optional read, a signal with a first value and a memo that keeps its value are not",
  { tags: ["rule:no-partial-equals"] },
  async () => {
    const rule = "no-partial-equals";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([6, 9, 13, 16, 20]);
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
  "a module augmentation of solid-js, @solidjs/web or one of their subpaths is found, and one of another module, a namespace and a global are not",
  { tags: ["rule:no-augment-solid-js"] },
  async () => {
    const rule = "no-augment-solid-js";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([3, 9, 13]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a string or a template that writes the :dir() pseudo-class is found, in either case, and a selector on the dir attribute and a function named dir are not",
  { tags: ["rule:no-dir-pseudo-class"] },
  async () => {
    const rule = "no-dir-pseudo-class";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([4, 5, 6]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test("a :hover key is found unless its value applies only where a mouse hovers, through a constant, a member, a template and an :is() list, and a selector that is no key and an attribute named hover are not", async () => {
  const rule = "no-hover-without-mouse";
  expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
    10, 11, 14, 15, 16, 18, 19, 20, 21, 22,
  ]);
  expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
});

test("a cursor that is a pointer or the cursor token in any condition is found unless the tap highlight beside it or in an object spread there is transparent, and another cursor and a property named pointer are not", async () => {
  const rule = "no-tap-highlight";
  expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
    9, 12, 14, 15, 16, 17, 18, 19,
  ]);
  expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
});

test("a button element is found in the sources of the animated parts, and one of the library's buttons and another package are not", async () => {
  const rule = "no-raw-button";
  expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([4, 5]);
  expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  expect(
    await filesRefused(rule, [
      "packages/animated/src/Target.tsx",
      "packages/animated/tests/target.browser.test.tsx",
      "packages/core/src/Target.tsx",
    ]),
  ).toEqual(["packages/animated/src/Target.tsx"]);
});

test("each file that waits for its touch look still breaks one of the two touch rules, so a finished file leaves the list", async () => {
  const lintConfig = {
    jsPlugins: [{ name: "osechi", specifier: pluginFile }],
    categories: { correctness: "off" },
    rules: { "osechi/no-hover-without-mouse": "error", "osechi/no-tap-highlight": "error" },
  };
  const found = await inTemporaryTree(
    { "touch.oxlintrc.json": JSON.stringify(lintConfig) },
    (root) => report(repositoryRoot, ["-c", join(root, "touch.oxlintrc.json"), ...waitingForTouch]),
  );
  expect([...new Set(found.map(({ filename }) => filename))].toSorted()).toEqual(waitingForTouch);
});

test(
  "Math.random, Date.now, performance.now and crypto.randomUUID are found at module scope and in a component body, and not in a function that is no component, a shadowed name, a new Date, a reference that is not called or a typeof",
  { tags: ["rule:no-nondeterminism-in-render"] },
  async () => {
    const rule = "no-nondeterminism-in-render";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([3, 4, 7, 8, 12, 15]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "a runner of fast-check is found as a named import, a re-export, a member of its namespace import by name or by a string, and a destructuring of it, and a property, a type, a shadowed namespace and a name another object holds are not",
  { tags: ["rule:test-runs-generated-property"] },
  async () => {
    const rule = "no-fast-check-runner";
    expect(await linesFoundIn(rule, fixture(`${rule}.broken.txt`))).toEqual([
      1, 2, 6, 7, 9, 10, 11, 12, 13, 16,
    ]);
    expect(await linesFoundIn(rule, fixture(`${rule}.clean.txt`))).toEqual([]);
  },
);

test(
  "the repository's lint configuration runs the ten osechi rules of the product sources over packages/*/src and apps/*/src, the two touch rules over packages/*/src, and none over a test",
  {
    tags: [
      "rule:no-module-scope-state",
      "rule:no-effect-writes-signal",
      "rule:no-prop-seeded-state",
      "rule:no-partial-equals",
      "rule:no-browser-global-in-render",
      "rule:no-signal-write-in-component-body",
      "rule:no-augment-solid-js",
      "rule:no-nondeterminism-in-render",
      "rule:no-dir-pseudo-class",
    ],
  },
  async () => {
    const reactive = fixture("no-module-scope-reactive.broken.txt");
    const writable = fixture("no-module-scope-let.broken.txt");
    const writing = fixture("no-effect-writes-signal.broken.txt");
    const seeded = fixture("no-prop-seeded-state.broken.txt");
    const partial = fixture("no-partial-equals.broken.txt");
    const browser = fixture("no-browser-global-in-render.broken.txt");
    const body = fixture("no-signal-write-in-component-body.broken.txt");
    const augment = fixture("no-augment-solid-js.broken.txt");
    const clock = fixture("no-nondeterminism-in-render.broken.txt");
    const jsx = fixture("no-module-scope-jsx.broken.txt");
    const dir = fixture("no-dir-pseudo-class.broken.txt");
    const hover = fixture("no-hover-without-mouse.broken.txt");
    const tap = fixture("no-tap-highlight.broken.txt");
    const lostRef = fixture(`${droppedRef}.broken.txt`);
    const tree = {
      "package.json": JSON.stringify({ name: "osechi-lint-wiring", type: "module" }),
      "vite.config.ts": `export default { lint: ${JSON.stringify(config.lint)} };\n`,
      "packages/any/src/reactive.tsx": reactive,
      "apps/any/src/nested/writable.ts": writable,
      "packages/any/tests/reactive.tsx": reactive,
      "packages/any/src/writing.tsx": writing,
      "apps/any/src/seeded.tsx": seeded,
      "packages/any/src/partial.tsx": partial,
      "packages/any/tests/partial.tsx": partial,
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
      "apps/any/src/clock.tsx": clock,
      "packages/any/tests/clock.tsx": clock,
      "apps/any/src/jsx.tsx": jsx,
      "packages/any/tests/jsx.tsx": jsx,
      "packages/any/src/dir.tsx": dir,
      "packages/any/tests/dir.tsx": dir,
      "packages/any/src/hover.tsx": hover,
      "packages/any/src/tap.tsx": tap,
      "packages/any/tests/hover.tsx": hover,
      "apps/any/src/tap.tsx": tap,
      "packages/any/src/lost-ref.tsx": lostRef,
      "packages/any/tests/lost-ref.tsx": lostRef,
      "apps/any/src/lost-ref.tsx": lostRef,
    };
    const found = await inTemporaryTree(tree, (root) => {
      symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
      return report(
        root,
        Object.keys(tree).filter((file) => !file.endsWith(".json")),
      );
    });
    const osechi = found.filter(({ code }) => code.startsWith("osechi("));
    expect([...new Set(osechi.map(({ filename }) => filename))].toSorted()).toEqual([
      "apps/any/src/body.tsx",
      "apps/any/src/browser.tsx",
      "apps/any/src/clock.tsx",
      "apps/any/src/jsx.tsx",
      "apps/any/src/lost-ref.tsx",
      "apps/any/src/nested/writable.ts",
      "apps/any/src/seeded.tsx",
      "packages/any/src/augment.ts",
      "packages/any/src/browser.tsx",
      "packages/any/src/dir.tsx",
      "packages/any/src/hover.tsx",
      "packages/any/src/lost-ref.tsx",
      "packages/any/src/partial.tsx",
      "packages/any/src/reactive.tsx",
      "packages/any/src/tap.tsx",
      "packages/any/src/writing.tsx",
      "packages/any/tests/lost-ref.tsx",
    ]);
  },
);

function rewriteLintImports(source: string): string {
  return source.replaceAll('from "#/', `from "${repositoryRoot}/`);
}

function linesFoundWithCopiedRule(rule: string, source: string, fixtureSource: string): number[] {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "osechi-lint-mutate-")));
  try {
    symlinkSync(join(repositoryRoot, "node_modules"), join(root, "node_modules"));
    mkdirSync(join(root, "rules"));
    writeFileSync(join(root, "rules", `${rule}.ts`), rewriteLintImports(source));
    writeFileSync(
      join(root, "osechi.ts"),
      [
        'import { definePlugin } from "vite-plus/lint/plugins";',
        `import { rule } from "./rules/${rule}.ts";`,
        "export default definePlugin({",
        '  meta: { name: "osechi" },',
        `  rules: { "${rule}": rule },`,
        "});",
        "",
      ].join("\n"),
    );
    writeFileSync(join(root, "Component.tsx"), fixtureSource);
    writeFileSync(
      join(root, "package.json"),
      JSON.stringify({ name: "osechi-lint-mutate", private: true }),
    );
    writeFileSync(
      join(root, ".oxlintrc.json"),
      JSON.stringify({
        jsPlugins: [{ name: "osechi", specifier: join(root, "osechi.ts") }],
        categories: { correctness: "off" },
        rules: { [`osechi/${rule}`]: "error" },
      }),
    );
    return report(root, ["-c", ".oxlintrc.json", "Component.tsx"]).flatMap(({ labels = [] }) =>
      labels.map(({ span }) => span.line),
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

function ruleSource(rule: string): string {
  return readFileSync(join(repositoryRoot, "scripts/lint/rules", `${rule}.ts`), "utf8");
}

function silenced(source: string): string {
  const next = source.replace("context.report({", "void ({");
  expect(next).not.toBe(source);
  return next;
}

test(
  "the browser-global fixture test fails when that rule no longer reports, and passes on the rule as written",
  { tags: ["rule:no-browser-global-in-render"] },
  () => {
    const rule = "no-browser-global-in-render";
    const broken = fixture(`${rule}.broken.txt`);
    const expected = [3, 4, 7, 8, 9, 10, 14, 17, 20, 23];
    expect(linesFoundWithCopiedRule(rule, ruleSource(rule), broken)).toEqual(expected);
    expect(linesFoundWithCopiedRule(rule, silenced(ruleSource(rule)), broken)).toEqual([]);
  },
);

test(
  "each module-scope fixture test fails when that rule no longer reports, and passes on the rule as written",
  { tags: ["rule:no-module-scope-state"] },
  () => {
    const cases = [
      {
        rule: "no-module-scope-reactive",
        expected: [4, 5, 6, 7, 8, 10, 14],
      },
      {
        rule: "no-module-scope-let",
        expected: [5, 10, 15],
      },
    ] as const;
    for (const { rule, expected } of cases) {
      const broken = fixture(`${rule}.broken.txt`);
      expect(linesFoundWithCopiedRule(rule, ruleSource(rule), broken)).toEqual([...expected]);
      expect(linesFoundWithCopiedRule(rule, silenced(ruleSource(rule)), broken)).toEqual([]);
    }
  },
);
