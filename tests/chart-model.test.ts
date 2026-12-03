import { spawnSync } from "node:child_process";
import {
  accessSync,
  chmodSync,
  constants,
  existsSync,
  globSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test } from "vite-plus/test";
import {
  besideModel,
  type ChartSetup,
  checkAndWriteChartFiles,
  shimLineOf,
} from "#/scripts/formal/chart.ts";
import { tlaTsCli } from "#/scripts/formal/paths.ts";
import { checkCompiled, compileModel } from "#/scripts/formal/run.ts";
import { withoutCdata } from "#/scripts/formal/tla-ts-java.ts";
import { inTemporaryTree } from "#/tests/support/temporary-tree.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const counterWith = (rule: string) =>
  [
    "let limit!: 2 | 3;",
    "let count = 0;",
    "",
    "export const up = () => {",
    "  if (count >= limit) return;",
    "  count += 1;",
    "};",
    "",
    `export const belowFour = () => ${rule};`,
    "",
  ].join("\n");
const counter = counterWith("count < 4");
const model = "counter.model.ts";
const setup = { limit: 3, count: 0 };

type Files = Awaited<ReturnType<typeof checkAndWriteChartFiles>>;

async function inChartFiles(
  use: (files: Files, read: (file: string) => string) => void,
  source = counter,
): Promise<void> {
  const files = await checkAndWriteChartFiles(model, setup, source);
  try {
    use(files, (file) => readFileSync(file, "utf8"));
  } finally {
    rmSync(files.folder, { recursive: true, force: true });
  }
}

function run(command: string, args: readonly string[], cwd: string) {
  return spawnSync(command, args, { cwd, encoding: "utf8" });
}

test("the scratch holds the spec tla-ts compiled, a module that pins the setup the chart draws, and a config that points at it", async () => {
  await inChartFiles((files, read) => {
    expect(read(join(files.folder, "CounterModel.tla"))).toContain("---- MODULE CounterModel ----");
    expect(read(files.spec)).toBe(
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
    const config = read(files.config);
    expect(config).toContain("SPECIFICATION PlaygroundSpec");
    expect(config).toContain("INVARIANTS belowFour");
    expect(config).not.toContain("SPECIFICATION Spec\n");
  });
});

test("the shim runs tla-ts with the arguments it is given, each kept whole", async () => {
  await inChartFiles((files, read) => {
    expect(() => accessSync(files.shim, constants.X_OK)).not.toThrow();
    const echo = join(files.folder, "echo");
    writeFileSync(echo, read(files.shim).replace("exec ", "printf '%s\\n' "));
    const words = run("sh", [echo, "two words", "it's"], files.folder).stdout.split("\n");

    expect(words).toEqual([
      process.execPath,
      join(repositoryRoot, "scripts/formal/tla-ts-java.ts"),
      "two words",
      "it's",
      "",
    ]);
  });
});

test("the shim's line runs a node and a script whose paths hold a space and a quote", async () => {
  const folder = "a b'c";
  await inTemporaryTree({ [`${folder}/node`]: "#!/bin/sh\nprintf '%s\\n' \"$@\"\n" }, (root) => {
    const node = join(root, folder, "node");
    const script = join(root, folder, "tla-ts-java.ts");
    chmodSync(node, 0o755);
    const ran = run("sh", ["-c", shimLineOf(node, script), "shim", "two words", "it's"], root);

    expect(ran.stderr).toBe("");
    expect(ran.stdout.split("\n")).toEqual([script, "two words", "it's", ""]);
  });
});

test("the shim answers tlc2.TLC on the chart with tla-ts's own result and exit status", async () => {
  const asTlc = (files: Files) => [
    "-cp",
    tlaTsCli,
    "tlc2.TLC",
    "-deadlock",
    "-config",
    files.config,
    files.spec,
  ];
  await inChartFiles((files) => {
    const checked = run(files.shim, asTlc(files), files.folder);

    expect(checked.stdout).toContain("Model checking completed. No error has been found.");
    expect(checked.status).toBe(0);
  });
  await inChartFiles((files) => {
    const broken = run(files.shim, asTlc(files), files.folder);
    const direct = run(process.execPath, [tlaTsCli, ...asTlc(files).slice(2)], files.folder);

    expect(broken.stdout).toContain("Invariant belowFour is violated");
    expect(broken.status).not.toBe(0);
    expect(broken.status).toBe(direct.status);
  }, counterWith("count < 3"));
});

test("the shim loads no module of the tla-ts library before it hands the call to tla-ts", async () => {
  const refuseTheLibrary = `data:text/javascript,${encodeURIComponent(
    'import { registerHooks } from "node:module"; registerHooks({ resolve: (name, context, next) => { if (name === "tla-ts") throw new Error("the shim loaded tla-ts"); return next(name, context); } });',
  )}`;
  const shim = join(repositoryRoot, "scripts/formal/tla-ts-java.ts");
  await inChartFiles((files) => {
    const checked = run(
      process.execPath,
      [
        "--import",
        refuseTheLibrary,
        shim,
        "-cp",
        tlaTsCli,
        "tlc2.TLC",
        "-deadlock",
        "-config",
        files.config,
        files.spec,
      ],
      files.folder,
    );

    expect(checked.stderr).not.toContain("the shim loaded tla-ts");
    expect(checked.status).toBe(0);
  });
});

test("the shim answers tla2sany.xml.XMLExporter with tla-ts's XML, holding no CDATA section, and its exit status", async () => {
  await inChartFiles((files) => {
    const asExporter = (spec: string) => [
      "tla2sany.xml.XMLExporter",
      "-o",
      "-I",
      files.folder,
      spec,
    ];
    const direct = run(process.execPath, [tlaTsCli, ...asExporter(files.spec)], files.folder);
    const exported = run(files.shim, ["-cp", tlaTsCli, ...asExporter(files.spec)], files.folder);

    expect(direct.stdout).toContain("<![CDATA[");
    expect(exported.status).toBe(0);
    expect(exported.stdout).toContain("<RootModule>CounterChart</RootModule>");
    expect(exported.stdout).not.toContain("CDATA");
    expect(exported.stdout).toContain("&lt;");

    const wrong = join(files.folder, "Wrong.tla");
    writeFileSync(wrong, "---- MODULE Wrong ----\nBroken == missing\n====\n");
    const refused = run(files.shim, ["-cp", tlaTsCli, ...asExporter(wrong)], files.folder);
    const directRefused = run(process.execPath, [tlaTsCli, ...asExporter(wrong)], files.folder);

    expect(refused.status).not.toBe(0);
    expect(refused.status).toBe(directRefused.status);
  });
});

const scriptFiles = ["*.ts", "*.tsx", "*.mjs", "*.js"];
const testFolder = /(^|\/)tests\//;
const writesAStatechart = /["'`]stateDiagram/;

test(
  "no module outside the tests writes a statechart, so pstack's statechart plugin draws every chart",
  { tags: ["rule:model-chart-drawn-pstack"] },
  () => {
    const listed = spawnSync(
      "git",
      ["ls-files", "--cached", "--others", "--exclude-standard", "--", ...scriptFiles],
      { cwd: repositoryRoot, encoding: "utf8" },
    );
    const drawing = listed.stdout
      .split("\n")
      .filter(
        (path) => path !== "" && !testFolder.test(path) && existsSync(join(repositoryRoot, path)),
      )
      .filter((path) => writesAStatechart.test(readFileSync(join(repositoryRoot, path), "utf8")))
      .map(
        (path) =>
          `${path} writes a Mermaid statechart. Delete it: pstack's statechart plugin draws each model's chart, through scripts/chart-model.ts and the Statechart step of open-pull-request.`,
      );

    expect(listed.status).toBe(0);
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
    const files = await checkAndWriteChartFiles(
      file.replace(/\.chart\.ts$/, ".model.ts"),
      loaded.setup,
    );
    rmSync(files.folder, { recursive: true, force: true });
  },
  60_000,
);

test("checkCompiled checks the compiled model, or a module that extends it in its place, under the config and the overrides it is given", async () => {
  const compiled = compileModel(model, counterWith("count < 3"));
  const pinned = {
    source:
      "---- MODULE Pinned ----\nEXTENDS CounterModel\nPinnedSpec == limit = 2 /\\ Spec\n====\n",
    config: compiled.config.replace("SPECIFICATION Spec", "SPECIFICATION PinnedSpec"),
  };
  const outcome = async (options: Parameters<typeof checkCompiled>[1] = {}) => {
    const result = await checkCompiled(compiled, options);
    return [result.status, result.violation?.name, result.initialStates?.distinct];
  };
  const noDeadlock = { checkDeadlock: false };

  expect(await outcome()).toEqual(["deadlock", "deadlock", 2]);
  expect(await outcome({ overrides: noDeadlock })).toEqual(["invariant-violation", "belowFour", 2]);
  expect(await outcome({ overrides: { ...noDeadlock, invariants: [] } })).toEqual([
    "success",
    undefined,
    2,
  ]);
  expect(await outcome({ root: pinned, overrides: noDeadlock })).toEqual(["success", undefined, 1]);
});

test("a setup that no initial state of the model matches is refused, because the chart would draw nothing and pass every rule", async () => {
  await expect(checkAndWriteChartFiles(model, { limit: 4, count: 0 }, counter)).rejects.toThrow(
    "counter.model.ts: no initial state of CounterModel matches the chart's setup",
  );
});

test("a setup that pins no variable is refused, because the chart would draw every setup of the model", async () => {
  await expect(checkAndWriteChartFiles(model, {}, counter)).rejects.toThrow(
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
  expect(withoutCdata("<pre-comments><![CDATA[a ]]]]><![CDATA[> b]]></pre-comments>")).toBe(
    "<pre-comments>a ]]&gt; b</pre-comments>",
  );
  expect(withoutCdata("<uniquename>Tail</uniquename>")).toBe("<uniquename>Tail</uniquename>");
});

test("the command prints the spec, the config, the view and the two variables a checker needs", () => {
  const model = "formal/tabs/step-over.model.ts";
  const printed = run(
    process.execPath,
    [join(repositoryRoot, "scripts/chart-model.ts"), model],
    repositoryRoot,
  );
  const spec = / {2}spec {7}(\S+\/StepOverChart\.tla)\n/.exec(printed.stdout)?.[1];
  try {
    expect(printed.status).toBe(0);
    expect(printed.stdout).toContain(`The chart of ${model} is ready to draw:`);
    expect(spec).toBeDefined();
    expect(printed.stdout).toContain(`  config     ${dirname(spec ?? "")}/StepOverChart.cfg\n`);
    expect(printed.stdout).toContain(join(repositoryRoot, "formal/tabs/step-over.view.ts"));
    expect(printed.stdout).toContain(`  JAVA       ${dirname(spec ?? "")}/java\n`);
    expect(printed.stdout).toContain(`  TLA2TOOLS  ${tlaTsCli}\n`);
  } finally {
    if (spec !== undefined) rmSync(dirname(spec), { recursive: true, force: true });
  }
});
