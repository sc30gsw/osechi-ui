import { spawnSync } from "node:child_process";
import { accessSync, constants, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { besideModel, withoutCdata, writeChartFiles } from "#/scripts/formal/chart.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const counter = [
  "let limit!: 2 | 3;",
  "let count = 0;",
  "",
  "export const up = () => {",
  "  if (count >= limit) return;",
  "  count += 1;",
  "};",
  "",
  "export const belowFour = () => count < 4;",
  "",
].join("\n");
const model = "counter.model.ts";
const setup = { limit: 3, count: 0 };

function chartFiles() {
  const files = writeChartFiles(model, setup, counter);
  return { ...files, read: (file: string) => readFileSync(file, "utf8") };
}

test("the scratch holds the spec tla-ts compiled, a module that pins the setup the chart draws, and a config that points at it", () => {
  const files = chartFiles();
  try {
    expect(files.read(join(files.folder, "CounterModel.tla"))).toContain(
      "---- MODULE CounterModel ----",
    );
    expect(files.read(files.spec)).toBe(
      [
        "---- MODULE CounterChart ----",
        "EXTENDS CounterModel",
        "PlaygroundSetup ==",
        "  /\\ limit = 3",
        "  /\\ count = 0",
        "PlaygroundSpec == PlaygroundSetup /\\ Spec",
        "====",
        "",
      ].join("\n"),
    );
    const config = files.read(files.config);
    expect(config).toContain("SPECIFICATION PlaygroundSpec");
    expect(config).toContain("INVARIANTS belowFour");
    expect(config).not.toContain("SPECIFICATION Spec\n");
  } finally {
    rmSync(files.folder, { recursive: true, force: true });
  }
});

test("the scratch holds a shim the plugin can run as its Java", () => {
  const files = chartFiles();
  try {
    expect(files.read(files.shim)).toMatch(/^#!\/bin\/sh\nexec \S+ \S+tla-ts-java\.ts "\$@"\n$/);
    expect(() => accessSync(files.shim, constants.X_OK)).not.toThrow();
  } finally {
    rmSync(files.folder, { recursive: true, force: true });
  }
});

test("a setup that pins no variable is refused, because the chart would draw every setup of the model", () => {
  expect(() => writeChartFiles(model, {}, counter)).toThrow(
    /CounterModel: the chart setup pins no variable/,
  );
});

test("the view and the setup are named beside the model", () => {
  expect(besideModel("formal/tabs/roving-list.model.ts", ".view.ts")).toBe(
    "formal/tabs/roving-list.view.ts",
  );
  expect(besideModel("formal/tabs/roving-list.model.ts", ".chart.ts")).toBe(
    "formal/tabs/roving-list.chart.ts",
  );
  expect(() => besideModel("formal/tabs/roving-list.ts", ".view.ts")).toThrow(
    /a model's name ends with \.model\.ts/,
  );
});

test("a module comment that holds angle brackets reaches the plugin as character data, not as a tag", () => {
  expect(
    withoutCdata("<pre-comments><![CDATA[(* Tail(<< >>) = << >> & more *)]]></pre-comments>"),
  ).toBe(
    "<pre-comments>(* Tail(&lt;&lt; &gt;&gt;) = &lt;&lt; &gt;&gt; &amp; more *)</pre-comments>",
  );
  expect(withoutCdata("<uniquename>Tail</uniquename>")).toBe("<uniquename>Tail</uniquename>");
});

test("the command prints the spec, the config, the view and the two variables a checker needs", () => {
  const model = "formal/tabs/step-over.model.ts";
  const run = spawnSync(process.execPath, [join(repositoryRoot, "scripts/chart-model.ts"), model], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  expect(run.status).toBe(0);
  expect(run.stdout).toContain(`The chart of ${model} is ready to draw:`);
  expect(run.stdout).toMatch(/ {2}spec {7}\S+\/StepOverChart\.tla\n/);
  expect(run.stdout).toMatch(/ {2}config {5}\S+\/StepOverChart\.cfg\n/);
  expect(run.stdout).toContain(join(repositoryRoot, "formal/tabs/step-over.view.ts"));
  expect(run.stdout).toMatch(/ {2}JAVA {7}\S+\/java\n/);
  expect(run.stdout).toContain(join(repositoryRoot, "node_modules/tla-ts/dist/cli.js"));
  rmSync(/ {2}spec {7}(\S+)\//.exec(run.stdout)?.[1] ?? "", { recursive: true, force: true });
});
