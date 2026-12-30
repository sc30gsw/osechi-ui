import { spawnSync } from "node:child_process";
import { globSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { expect, inject, test } from "vite-plus/test";
import e2eConfig from "#/e2e.config.ts";
import agentsE2eConfig from "#/e2e.agents.config.ts";
import devE2eConfig from "#/e2e.dev.config.ts";
import storybookE2eConfig from "#/e2e.storybook.config.ts";
import stylexE2eConfig from "#/e2e.stylex.config.ts";
import { browserType, engineNames, enginesToVerify } from "#/scripts/browser-engines.mjs";
import { pnpmSettings } from "#/scripts/pnpm-settings.ts";
import {
  isImportDeclaration,
  isNamedImports,
  isNamespaceImport,
  isStringLiteral,
} from "#/scripts/syntax/ast.ts";
import { parseText } from "#/scripts/syntax/program.ts";
import { e2eFilesOf } from "#/tests/support/e2e-files.ts";
import { type Manifest, repositoryRoot, rootManifest } from "#/tests/support/workspace.ts";

const changedSince = "${OSECHI_E2E_CHANGED_SINCE:+--changed-since $OSECHI_E2E_CHANGED_SINCE}";
const configKeys = ["filters", "retries", "targets", "tests"];
const targetKeys = ["app", "engine", "name"];
const anyFreePortUrl = /^http:\/\/127\.0\.0\.1:0$/;
const playgroundDirectory = "apps/playground";

function outside(keys: readonly string[], allowed: readonly string[]): string[] {
  return keys.filter((key) => !allowed.includes(key));
}

test(
  "the e2e config sets only the tests glob, the retries, the filters and the targets, and each target only its name, engine and app, so no model, agent or key reaches a run and every step stays deterministic",
  { tags: ["rule:e2e-suite-config-ts"] },
  () => {
    expect(
      outside(Object.keys(e2eConfig), configKeys),
      "e2e.config.ts: CI runs only deterministic e2e steps. Run agent.act, explore and bug bashes locally, with a config of their own.",
    ).toEqual([]);
    expect(e2eConfig.targets.flatMap((target) => outside(Object.keys(target), targetKeys))).toEqual(
      [],
    );
  },
);

test("the e2e config has a target for each engine the run verifies, so a local run skips a missing engine and downloads none", () => {
  expect(e2eConfig.targets.map(({ name }) => name)).toEqual(enginesToVerify());
});

test.for([
  [
    "development e2e config",
    devE2eConfig,
    ["apps/playground/tests/dev/**/*.e2e.ts", "!apps/playground/tests/dev/**/*-agent.model.e2e.ts"],
  ],
  ["agent replay e2e config", agentsE2eConfig, "apps/playground/tests/dev/*-agent.model.e2e.ts"],
] as const)(
  "the %s adds only services and one worker for every engine however many files it collects, keeps each engine to its own worker, collects only its own development e2e files, and gives every engine a development server whose log is its own",
  { tags: ["rule:e2e-dev-one-page-per-engine"] },
  ([, config, tests]) => {
    expect(outside(Object.keys(config), [...configKeys, "services", "workers"])).toEqual([]);
    expect(config.workers).toBe(config.targets.length);
    expect(config.targets.map(({ engine }) => engine.workers)).toEqual(config.targets.map(() => 1));
    expect(config.tests).toEqual(tests);
    expect(e2eFilesOf(config.tests).length).toBeGreaterThan(0);
    expect(config.targets.map(({ name }) => name)).toEqual(enginesToVerify());
    expect(config.targets.flatMap((target) => outside(Object.keys(target), targetKeys))).toEqual(
      [],
    );
    const logs = config.targets.map(({ app }) => app.command.log);

    expect(new Set(logs).size).toBe(logs.length);
    for (const { app } of config.targets) {
      expect(app.url).toMatch(anyFreePortUrl);
      expect(app.command.cwd).toBe(playgroundDirectory);
      expect(app.command.env.NODE_ENV).toBe("development");
      expect(app.command.env.OSECHI_SERVER_IGNORE_STDIN).toBe("1");
    }
  },
);

test("the development e2e config and the agent replay e2e config collect no file of each other's, and between them every development e2e file", () => {
  const dev = e2eFilesOf(devE2eConfig.tests);
  const agents = e2eFilesOf(agentsE2eConfig.tests);

  expect(dev.filter((file) => agents.includes(file))).toEqual([]);
  expect([...dev, ...agents].sort()).toEqual(
    globSync("apps/playground/tests/dev/**/*.e2e.ts", { cwd: repositoryRoot }).sort(),
  );
});

test("every Vite+ e2e server passes --bypass-lock", () => {
  for (const { app } of [
    ...devE2eConfig.targets,
    ...agentsE2eConfig.targets,
    ...stylexE2eConfig.targets,
  ]) {
    expect(app.command.args).toContain("--bypass-lock");
  }
});

test("the built playground's e2e readiness probe asks for one small section, because e2e gives each probe two seconds and the whole page takes a busy machine longer", () => {
  for (const { app } of e2eConfig.targets) {
    expect(app.readyUrl).toBe("http://127.0.0.1:{port}/?section=SpaceSection");
  }
});

test("the development e2e readiness probe asks for Vite's client, not the streamed page", () => {
  for (const { app } of [...devE2eConfig.targets, ...agentsE2eConfig.targets]) {
    expect(app.readyUrl).toBe("http://127.0.0.1:{port}/@vite/client");
  }
});

test("the Storybook e2e config adds only services and one worker for every engine, collects only Storybook e2e files, and gives every engine a static server whose log is its own", () => {
  expect(outside(Object.keys(storybookE2eConfig), [...configKeys, "services", "workers"])).toEqual(
    [],
  );
  expect(storybookE2eConfig.workers).toBe(engineNames.length);
  expect(storybookE2eConfig.tests).toBe("apps/storybook/tests/**/*.e2e.ts");
  expect(storybookE2eConfig.targets.map(({ name }) => name)).toEqual(enginesToVerify());
  expect(
    storybookE2eConfig.targets.flatMap((target) => outside(Object.keys(target), targetKeys)),
  ).toEqual([]);
  const logs = storybookE2eConfig.targets.map(({ app }) => app.command.log);

  expect(new Set(logs).size).toBe(logs.length);
  for (const { app } of storybookE2eConfig.targets) {
    expect(app.url).toMatch(anyFreePortUrl);
    expect(app.command.executable).toBe(process.execPath);
  }
});

test("the StyleX consumer e2e config adds only services and one worker for every engine and file, collects only StyleX consumer e2e files, and gives every engine a preview server whose log is its own", () => {
  expect(outside(Object.keys(stylexE2eConfig), [...configKeys, "services", "workers"])).toEqual([]);
  expect(stylexE2eConfig.workers).toBe(
    stylexE2eConfig.targets.length *
      globSync(stylexE2eConfig.tests, { cwd: repositoryRoot }).length,
  );
  expect(stylexE2eConfig.tests).toBe("apps/stylex-consumer/tests/**/*.e2e.ts");
  expect(stylexE2eConfig.targets.map(({ name }) => name)).toEqual(enginesToVerify());
  expect(
    stylexE2eConfig.targets.flatMap((target) => outside(Object.keys(target), targetKeys)),
  ).toEqual([]);
  const logs = stylexE2eConfig.targets.map(({ app }) => app.command.log);

  expect(new Set(logs).size).toBe(logs.length);
  for (const { app } of stylexE2eConfig.targets) {
    expect(app.url).toMatch(anyFreePortUrl);
    expect(app.command.cwd).toBe("apps/stylex-consumer");
    expect(app.command.args).toContain("{port}");
  }
});

function buildFolderOf(executable: string): string {
  const folder = dirname(executable);
  return basename(folder).startsWith("chromium-") ? folder : buildFolderOf(folder);
}

test("where only Chromium is installed, the e2e config has a Chromium target alone, so a local run skips the other engines and downloads none", () => {
  const browsers = mkdtempSync(join(tmpdir(), "e2e-engines-"));
  const chromium = buildFolderOf(browserType("chromium").executablePath());
  symlinkSync(chromium, join(browsers, basename(chromium)));
  try {
    const run = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'const { default: config } = await import("#/e2e.config.ts"); console.log(JSON.stringify(config.targets.map(({ name }) => name)));',
      ],
      {
        cwd: repositoryRoot,
        env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsers, CI: "" },
        encoding: "utf8",
      },
    );

    expect(run.status, run.stderr).toBe(0);
    expect(JSON.parse(run.stdout)).toEqual(["chromium"]);
  } finally {
    rmSync(browsers, { recursive: true, force: true });
  }
});

test.runIf(Boolean(process.env.CI))(
  "in CI the e2e config has a target for every engine, or for each that OSECHI_ENGINES names",
  () => {
    const named = process.env.OSECHI_ENGINES?.trim();
    expect(e2eConfig.targets.map(({ name }) => name)).toEqual(
      named ? named.split(/\s+/) : engineNames,
    );
  },
);

test("each e2e target serves the built playground from its folder on a port the system gives, so two runs never meet", () => {
  for (const { app } of e2eConfig.targets) {
    expect(app.url).toMatch(anyFreePortUrl);
    expect(app.command.cwd).toBe(playgroundDirectory);
    expect(app.command.env.PORT).toBe("{port}");
  }
});

test("each e2e target logs its server to a file of its own, so the logs of two engines never mix", () => {
  const logs = e2eConfig.targets.map(({ app }) => app.command.log);

  expect(logs.length).toBeGreaterThan(0);
  expect(new Set(logs).size).toBe(logs.length);
});

test("the e2e runner and the Vitest projects collect no file of each other's", () => {
  const e2eFiles = [
    ...globSync(e2eConfig.tests, { cwd: repositoryRoot }),
    ...e2eFilesOf(devE2eConfig.tests),
    ...e2eFilesOf(agentsE2eConfig.tests),
    ...globSync(storybookE2eConfig.tests, { cwd: repositoryRoot }),
    ...globSync(stylexE2eConfig.tests, { cwd: repositoryRoot }),
  ];
  const vitestFiles = Object.values(inject("testFilesOfEachProject")).flat();

  expect(e2eFiles.length).toBeGreaterThan(0);
  expect(new Set(e2eFiles).size).toBe(e2eFiles.length);
  expect(e2eFiles.filter((file) => vitestFiles.includes(file))).toEqual([]);
  expect(e2eFiles.filter((file) => !file.endsWith(".e2e.ts"))).toEqual([]);
  expect(vitestFiles.filter((file) => file.endsWith(".e2e.ts"))).toEqual([]);
});

test(
  "every e2e run turns e2e's telemetry off, e2e:run adds --changed-since only when OSECHI_E2E_CHANGED_SINCE is set, and vp run test:e2e builds the packages before it, so the suite never reads a stale build",
  {
    tags: ["rule:e2e-run-affected-tests"],
  },
  () => {
    const scripts = rootManifest().scripts ?? {};

    expect(scripts.e2e).toBe("E2E_TELEMETRY_DISABLED=1 e2e");
    expect(scripts["test:e2e"]).toBe(
      "vp run build:packages && vp run e2e:run && vp run e2e:dev && vp run e2e:agents && vp run e2e:storybook && vp run e2e:stylex",
    );
    expect(scripts["e2e:run"]).toBe(`E2E_TELEMETRY_DISABLED=1 e2e run ${changedSince}`);
    const suites = Object.keys(scripts)
      .map((name) => /^e2e:(?!run$)(.+)$/.exec(name)?.[1])
      .filter((suite) => suite !== undefined);

    expect(suites.toSorted()).toEqual(["agents", "dev", "storybook", "stylex"]);
    for (const suite of suites) {
      expect(scripts[`e2e:${suite}`]).toBe(`vp run e2e:run --config e2e.${suite}.config.ts`);
    }
  },
);

const sharedBrowsers = [...engineNames, "chromium-headless-shell"];

function packageJsonOf(name: string): string {
  return realpathSync(join(repositoryRoot, "node_modules", name, "package.json"));
}

function browserRevisionsOf(fromPackage: string): Record<string, string> {
  const coreDirectory = dirname(
    createRequire(packageJsonOf(fromPackage)).resolve("playwright-core/package.json"),
  );
  const manifest: { browsers: { name: string; revision: string }[] } = JSON.parse(
    readFileSync(join(coreDirectory, "browsers.json"), "utf8"),
  );
  const byName = new Map(manifest.browsers.map(({ name, revision }) => [name, revision]));
  return Object.fromEntries(sharedBrowsers.map((name) => [name, byName.get(name) ?? ""]));
}

test("the playwright-core that @e2e-dev/web resolves uses the same browser revisions as playwright's, so both runners share the installed browsers", () => {
  const webRevisions = browserRevisionsOf("@e2e-dev/web");
  const playwrightRevisions = browserRevisionsOf("playwright");

  for (const name of sharedBrowsers) {
    expect(webRevisions[name], name).not.toBe("");
  }
  expect(webRevisions).toEqual(playwrightRevisions);
});

test("pnpm overrides @e2e-dev/web's playwright-core exactly while the package pins another version than playwright does", () => {
  const coreOf = (name: string) =>
    (JSON.parse(readFileSync(packageJsonOf(name), "utf8")) as Manifest).dependencies?.[
      "playwright-core"
    ];

  expect(
    Object.hasOwn(pnpmSettings().overrides, "@e2e-dev/web>playwright-core"),
    "Keep the @e2e-dev/web>playwright-core override and the playwright-core pin in pnpm-workspace.yaml while the two pins differ, and delete both once they are the same.",
  ).toBe(coreOf("@e2e-dev/web") !== coreOf("playwright"));
});

const runnerModules = ["@e2e-dev/web", "e2e"];

const fixtureModule = /^#\/tests\/support\/e2e-.+\.ts$/;
const fixtureTestNames = ["test", "manuallyOpenedTest", "interfaceTest"];

function takesTestFromFixture(source: string): boolean {
  return parseText(source, ".ts").statements.some((statement) => {
    if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) {
      return false;
    }
    if (!fixtureModule.test(statement.moduleSpecifier.text)) return false;
    const bindings = statement.importClause?.namedBindings;
    if (bindings === undefined || !isNamedImports(bindings)) return false;
    return bindings.elements.some((element) =>
      fixtureTestNames.includes((element.propertyName ?? element.name).text),
    );
  });
}

function importsTheRunnersTest(source: string): boolean {
  return parseText(source, ".ts").statements.some((statement) => {
    if (!isImportDeclaration(statement) || !isStringLiteral(statement.moduleSpecifier)) {
      return false;
    }
    if (!runnerModules.includes(statement.moduleSpecifier.text)) return false;
    const bindings = statement.importClause?.namedBindings;
    if (bindings === undefined) return false;
    if (isNamespaceImport(bindings)) return true;
    return (
      isNamedImports(bindings) &&
      bindings.elements.some((element) => (element.propertyName ?? element.name).text === "test")
    );
  });
}

test("every e2e test file takes test as test from a target fixture under tests/support, and none takes it from @e2e-dev/web or e2e, by name or through a namespace", () => {
  expect(importsTheRunnersTest('import { describe, test } from "@e2e-dev/web";')).toBe(true);
  expect(importsTheRunnersTest('import { test as plain } from "@e2e-dev/web";')).toBe(true);
  expect(importsTheRunnersTest('import { test } from "e2e";')).toBe(true);
  expect(importsTheRunnersTest('import * as web from "@e2e-dev/web";')).toBe(true);
  expect(importsTheRunnersTest('import { expect, type Screen } from "e2e";')).toBe(false);
  expect(importsTheRunnersTest('import { type Browser, describe } from "@e2e-dev/web";')).toBe(
    false,
  );
  expect(takesTestFromFixture('import { test } from "#/tests/support/e2e-playground.ts";')).toBe(
    true,
  );
  expect(
    takesTestFromFixture(
      'import { manuallyOpenedTest as test } from "#/tests/support/e2e-playground.ts";',
    ),
  ).toBe(true);
  expect(takesTestFromFixture('import { test } from "@e2e-dev/web";')).toBe(false);
  const e2eFiles = [
    ...globSync(e2eConfig.tests, { cwd: repositoryRoot }),
    ...e2eFilesOf(devE2eConfig.tests),
    ...e2eFilesOf(agentsE2eConfig.tests),
    ...globSync(storybookE2eConfig.tests, { cwd: repositoryRoot }),
    ...globSync(stylexE2eConfig.tests, { cwd: repositoryRoot }),
  ];

  expect(e2eFiles.length).toBeGreaterThan(0);
  expect(
    e2eFiles.filter((file) => {
      const source = readFileSync(join(repositoryRoot, file), "utf8");
      return importsTheRunnersTest(source) || !takesTestFromFixture(source);
    }),
  ).toEqual([]);
});
