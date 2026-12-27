import { spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import { besideModel, type ChartSetup, checkAndWriteChartFiles } from "#/scripts/formal/chart.ts";
import { checkerCommand } from "#/scripts/formal/tlc.ts";
import { outsideSkills } from "#/scripts/package-skills.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { git, pathsIn } from "#/scripts/git.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const chartChecker = join(repositoryRoot, "scripts/formal/chart-checker.ts");

const counterWith = (rule: string) =>
  [
    "---- MODULE Counter ----",
    "EXTENDS Integers",
    "VARIABLES limit, count",
    "vars == <<limit, count>>",
    "Init == limit \\in {2, 3} /\\ count = 0",
    "up == count < limit /\\ count' = count + 1 /\\ UNCHANGED limit",
    "done == count = limit /\\ UNCHANGED vars",
    "Next == up \\/ done",
    "Spec == Init /\\ [][Next]_vars",
    `belowFour == ${rule}`,
    "====",
    "",
  ].join("\n");
const config = "SPECIFICATION Spec\nINVARIANTS\n  belowFour\n";
const model = "formal/Counter.tla";
const setup = { limit: 3, count: 0 };

type Files = Awaited<ReturnType<typeof checkAndWriteChartFiles>>;

async function inChartFiles(
  use: (files: Files, read: (file: string) => string) => void,
  chartSetup: ChartSetup = setup,
): Promise<void> {
  await inTemporaryTree(
    { "formal/Counter.tla": counterWith("count < 4"), "formal/Counter.cfg": config },
    async (root) => {
      const files = await checkAndWriteChartFiles(model, chartSetup, root);
      try {
        use(files, (file) => readFileSync(file, "utf8"));
      } finally {
        rmSync(files.folder, { recursive: true, force: true });
      }
    },
  );
}

function run(command: string, args: readonly string[], cwd: string) {
  return spawnSync(command, args, { cwd, encoding: "utf8" });
}

test("the scratch holds the model's modules, a module that pins the setup the chart draws, and a config that points at it", async () => {
  await inChartFiles((files, read) => {
    expect(read(join(files.folder, "Counter.tla"))).toContain("---- MODULE Counter ----");
    expect(read(files.spec)).toBe(
      [
        "---- MODULE CounterChart ----",
        "EXTENDS Counter",
        "PlaygroundSetup ==",
        "  /\\ limit = 3",
        "  /\\ count = 0",
        "PlaygroundSpec == PlaygroundSetup /\\ Spec",
        "====",
        "",
      ].join("\n"),
    );
    const written = read(files.config);
    expect(written).toContain("SPECIFICATION PlaygroundSpec");
    expect(written).toContain("belowFour");
    expect(written).not.toContain("SPECIFICATION Spec\n");
  });
});

const scriptFiles = ["*.ts", "*.tsx", "*.mjs", "*.js"];
const testFolder = /(^|\/)tests\//;
const writesAStatechart = /["'`]stateDiagram/;
const vendoredFolders = outsideSkills().map(({ name }) => `.agents/skills/${name}/`);

test(
  "no module outside the tests and the vendored skills writes a statechart, so pstack's statechart plugin draws every chart",
  { tags: ["rule:model-chart-drawn-pstack"] },
  () => {
    const listed = git([
      "-C",
      repositoryRoot,
      "ls-files",
      "-z",
      "--cached",
      "--others",
      "--exclude-standard",
      "--",
      ...scriptFiles,
    ]);
    const drawing = pathsIn(listed)
      .filter((path) => !vendoredFolders.some((folder) => path.startsWith(folder)))
      .filter((path) => !testFolder.test(path) && existsSync(join(repositoryRoot, path)))
      .filter((path) => writesAStatechart.test(readFileSync(join(repositoryRoot, path), "utf8")))
      .map(
        (path) =>
          `${path} writes a Mermaid statechart. Delete it: pstack's statechart plugin draws each model's chart, through scripts/chart-model.ts and the Statechart step of open-pull-request.`,
      );

    expect(drawing).toEqual([]);
  },
);

const chartSetups = globSync("formal/**/*.chart.ts", { cwd: repositoryRoot });

test("the formal models have chart setups to check", () => {
  expect(chartSetups.length).toBeGreaterThanOrEqual(3);
});

test.each(chartSetups)(
  "the setup in %s is a state its model starts in",
  async (file) => {
    const loaded: { setup: ChartSetup } = await import(
      pathToFileURL(join(repositoryRoot, file)).href
    );
    const files = await checkAndWriteChartFiles(file.replace(/\.chart\.ts$/, ".tla"), loaded.setup);
    rmSync(files.folder, { recursive: true, force: true });
  },
  60_000,
);

test("a setup that no initial state of the model matches is refused, because the chart would draw nothing and pass every rule", async () => {
  await expect(inChartFiles(() => undefined, { limit: 4, count: 0 })).rejects.toThrow(
    "formal/Counter.tla: no initial state of Counter matches the chart's setup",
  );
});

test("a setup that pins no variable is refused, because the chart would draw every setup of the model", async () => {
  await expect(inChartFiles(() => undefined, {})).rejects.toThrow(
    /Counter: the chart setup pins no variable/,
  );
});

test("the view and the setup are named beside the model", () => {
  expect(besideModel("formal/tabs/RovingList.tla", ".view.ts")).toBe(
    "formal/tabs/RovingList.view.ts",
  );
  expect(besideModel("formal/tabs/RovingList.tla", ".chart.ts")).toBe(
    "formal/tabs/RovingList.chart.ts",
  );
  expect(() => besideModel("formal/tabs/roving-list.ts", ".view.ts")).toThrow(
    /a model's name ends with \.tla/,
  );
});

test("the command prints the spec, the config, the view and the two variables the plugin needs", async () => {
  const printed = run(
    process.execPath,
    [join(repositoryRoot, "scripts/chart-model.ts"), "formal/tabs/StepOver.tla"],
    repositoryRoot,
  );
  const spec = / {2}spec {7}(\S+\/StepOverChart\.tla)\n/.exec(printed.stdout)?.[1];
  try {
    expect(printed.status).toBe(0);
    expect(printed.stdout).toContain("The chart of formal/tabs/StepOver.tla is ready to draw:");
    expect(spec).toBeDefined();
    expect(printed.stdout).toContain(`  config     ${dirname(spec ?? "")}/StepOverChart.cfg\n`);
    expect(printed.stdout).toContain(join(repositoryRoot, "formal/tabs/StepOver.view.ts"));
    expect(printed.stdout).toContain(`  JAVA       ${chartChecker}\n`);
    expect(printed.stdout).toContain(`  TLA2TOOLS  ${checkerCommand}\n`);
  } finally {
    if (spec !== undefined) rmSync(dirname(spec), { recursive: true, force: true });
  }
});

test("the checker the command names writes what pstack's statechart reads: a step named by its action alone and a module with no comment in its XML", async () => {
  await inTemporaryTree(
    {
      "Steps.tla": [
        "---- MODULE Steps ----",
        "EXTENDS Naturals",
        "VARIABLE at",
        "Init == at = 0",
        "(* A comment before a definition. *)",
        "move(by) == at' = (at + by) % 3",
        "Next == \\E by \\in 1..2 : move(by)",
        "Spec == Init /\\ [][Next]_at",
        "====",
        "",
      ].join("\n"),
      "Steps.cfg": "SPECIFICATION Spec\n",
    },
    (root) => {
      const checked = run(
        chartChecker,
        ["tlc2.TLC", "-dump", "dot,actionlabels", "steps.dot", "Steps.tla"],
        root,
      );
      expect(checked.stdout).toContain("No error has been found.");
      const labels = [
        ...readFileSync(join(root, "steps.dot"), "utf8").matchAll(/ -> \S+ \[label="([^"]*)"/g),
      ].map(([, label]) => label);
      expect(new Set(labels)).toEqual(new Set(["move"]));
      const xml = run(chartChecker, ["tla2sany.xml.XMLExporter", "-o", "Steps.tla"], root).stdout;
      expect(xml).toContain("<uniquename>move</uniquename>");
      expect(xml).not.toContain("CDATA");
    },
  );
});

test.each(["check-model.ts", "chart-model.ts"])(
  "%s with no model prints its usage line and exits 2",
  (script) => {
    const printed = run(
      process.execPath,
      [join(repositoryRoot, "scripts", script)],
      repositoryRoot,
    );
    expect([printed.status, printed.stderr]).toEqual([2, `usage: ${script} <model>.tla\n`]);
  },
);
