import "#/scripts/supported-node.ts";
import solid from "@solidjs/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import type { BrowserCommand } from "vite-plus/test/node";
import { availableParallelism } from "node:os";
import { join } from "node:path";
import { storiesProject } from "#/apps/storybook/stories-project.ts";
import { storiesServers } from "#/apps/storybook/tests/support/test-servers.ts";
import { browserInEveryEngine } from "#/scripts/browser-instances.ts";
import { lintSettings } from "#/scripts/lint/settings.ts";
import { allowedRuntimeDependencyNames } from "#/scripts/runtime-dependencies.ts";
import { ShardSequencer } from "#/scripts/shard-sequencer.ts";
import { storyControls } from "#/scripts/story-controls.ts";
import {
  elementsByIdentity,
  fullscreenRefused,
  nodeTestFiles,
  packagesBuiltFirst,
  pointerAway,
  uiSdkStrict,
} from "#/tests/support/project-setups.ts";
import { playedStoriesVariable, unreachedComponentsVariable } from "#/scripts/repository.ts";
import { runsVariable } from "#/tests/support/property-runs.ts";
import { seedNotice, seedVariable } from "#/tests/support/property-seed.ts";
import { anyFreePort } from "#/tests/support/server-process.ts";
import { specCommands } from "#/packages/core/spec/commands.ts";
import { serverPageCommands } from "#/packages/core/tests/server-page-command.ts";
import { pointerCommands } from "#/tests/support/pointer-command.ts";
import { formalCommands } from "#/tests/support/state-graph-command.ts";
import { memoryCommands } from "#/tests/support/collect-garbage.ts";

const vendoredFiles = [".claude/**", "skills-lock.json"];
const filesOwnedByOtherTools = [".agents/**", ...vendoredFiles];
const lintIgnoresOfOtherTools = [
  ".agents/skills/*/*",
  "!.agents/skills/*/checks.ts",
  ...vendoredFiles,
];
const tablesKeptCompact = ["MIGRATION.md"];
const ruleFixtures = ["tests/fixtures/**"];
const mutationInputsKeptAsWritten = ["apps/storybook/fixtures/mutation-inputs/**"];
const storySpec = "apps/storybook/tests/story-spec.test.ts";
const storyRecordsSetup = "apps/storybook/story-records-command.ts";
const browserTests =
  "packages/{animated,carousel,data-grid,dropzone,form,modals,primitives}/tests/**/*.browser.test.{ts,tsx}";
const fullscreenTests = "packages/primitives/tests/create-fullscreen-*.browser.test.ts";
const configuratorTests = "apps/configurator/tests/**/*.browser.test.{ts,tsx}";
const specRoot = join(import.meta.dirname, "packages/core");
const specTestsInTheirRoot = "tests/**/*.browser.test.{ts,tsx}";
const specTests = `packages/core/${specTestsInTheirRoot}`;
const rulesTests = ["tests/rules/**/*.test.ts", "tests/property-runner.test.ts"];
const storybookConfigDirectory = join(import.meta.dirname, "apps/storybook/.storybook");
const preBundledForBrowserTests = ["axe-core", "fast-check", "vite-plus/test/browser"];
const preBundledForSpecTests = [
  "@stylexjs/stylex",
  "axe-core",
  "fast-check",
  "vite-plus/test/browser",
];
const givenToTheTests = Object.fromEntries(
  [seedVariable, runsVariable, unreachedComponentsVariable, playedStoriesVariable].map((name) => [
    name,
    process.env[name] ?? "",
  ]),
);
const seedNoticeShown = `${seedVariable}_NOTICE_SHOWN`;
const seedNoticeText = seedNotice(process.env[seedVariable]);
if (seedNoticeText !== undefined && process.env[seedNoticeShown] === undefined) {
  process.env[seedNoticeShown] = "yes";
  process.stderr.write(`${seedNoticeText}\n`);
}

const sequenceGroup = { browser: 1, fullscreen: 2, node: 3, others: 4, storySpec: 5 } as const;
const timeouts = { testTimeout: 30_000, hookTimeout: 30_000 } as const;

function inGroup(groupOrder: number) {
  return <P extends { test?: object }>(project: P) => ({
    ...project,
    test: { ...project.test, sequence: { groupOrder } },
  });
}

function withPackagesBuiltFirst<P extends { test?: object }>(project: P) {
  const own: unknown =
    project.test !== undefined && "globalSetup" in project.test ? project.test.globalSetup : [];
  const ownSetups = [own].flat().filter((file) => typeof file === "string");
  const globalSetup = [...packagesBuiltFirst, ...ownSetups].map((file) =>
    join(import.meta.dirname, file),
  );
  return { ...project, test: { ...project.test, globalSetup } };
}

function withSetups<P extends { test?: object }>(project: P, setups: readonly string[]) {
  const own: unknown =
    project.test !== undefined && "setupFiles" in project.test ? project.test.setupFiles : [];
  const ownSetups = [own].flat().filter((file) => typeof file === "string");
  const setupFiles = [...setups.map((file) => join(import.meta.dirname, file)), ...ownSetups];
  return { ...project, test: { ...project.test, setupFiles } };
}

function withUiSdkStrict<P extends { test?: object }>(project: P) {
  return withSetups(project, [uiSdkStrict]);
}

function withBrowserSetups<P extends { test?: object }>(project: P) {
  const browser: unknown =
    project.test !== undefined && "browser" in project.test ? project.test.browser : undefined;
  if (typeof browser !== "object" || browser === null) return withSetups(project, []);
  const own: unknown = Reflect.get(browser, "commands");
  Object.assign(browser, { commands: Object.assign({}, own, pointerCommands) });
  const sharesItsBrowser =
    project.test === undefined || Reflect.get(project.test, "fileParallelism") !== false;
  return withSetups(project, [
    pointerAway,
    elementsByIdentity,
    ...(sharesItsBrowser ? [fullscreenRefused] : []),
  ]);
}

function withoutRefresh<P extends { test: object }>(project: P) {
  return {
    ...project,
    extends: false as const,
    plugins: lazyPlugins(() => [solid({ refresh: false })]),
    test: {
      ...project.test,
      ...timeouts,
      strictTags: false,
      env: givenToTheTests,
    },
  };
}

type InEveryEngine = {
  name: string;
  include: string;
  exclude?: readonly string[];
  oneFileAtATime?: boolean;
  preBundled: readonly string[];
  root?: string;
  leftToTheLinkedBuild?: readonly string[];
  commands?: Readonly<Record<string, BrowserCommand<never[]>>>;
};

function inEveryEngine({
  name,
  include,
  exclude = [],
  oneFileAtATime = false,
  preBundled,
  root,
  leftToTheLinkedBuild = [],
  commands = {},
}: InEveryEngine) {
  return {
    extends: true,
    ...(root === undefined ? {} : { root }),
    optimizeDeps: { include: [...preBundled], exclude: [...leftToTheLinkedBuild] },
    test: {
      name,
      include: [include],
      exclude: ["**/node_modules/**", ...exclude],
      fileParallelism: !oneFileAtATime,
      api: { port: anyFreePort, strictPort: true },
      browser: Object.assign(browserInEveryEngine(), { commands }),
    },
  };
}

const projects = [
  {
    extends: true,
    test: {
      name: "rules",
      environment: "node",
      maxWorkers: Math.max(1, Math.min(4, Math.floor(availableParallelism() / 2))),
      include: rulesTests,
    },
  },
  inGroup(sequenceGroup.browser)(
    inEveryEngine({
      name: "browser",
      include: browserTests,
      exclude: [fullscreenTests],
      preBundled: preBundledForBrowserTests,
      leftToTheLinkedBuild: allowedRuntimeDependencyNames(),
      commands: formalCommands,
    }),
  ),
  inGroup(sequenceGroup.fullscreen)(
    inEveryEngine({
      name: "fullscreen",
      include: fullscreenTests,
      oneFileAtATime: true,
      preBundled: preBundledForBrowserTests,
      leftToTheLinkedBuild: allowedRuntimeDependencyNames(),
    }),
  ),
  inGroup(sequenceGroup.node)({
    extends: true,
    plugins: [storyControls()],
    test: {
      name: "node",
      environment: "node",
      include: [...nodeTestFiles],
      exclude: [
        "**/node_modules/**",
        browserTests,
        configuratorTests,
        specTests,
        ...ruleFixtures,
        ...rulesTests,
        storySpec,
      ],
      globalSetup: ["tests/support/global-setup.ts"],
      setupFiles: [
        "apps/playground/tests/support/console-check.ts",
        "tests/support/solid-diagnostics-check.ts",
      ],
    },
  }),
  ...[
    withoutRefresh(
      inEveryEngine({
        name: "component spec",
        root: specRoot,
        include: specTestsInTheirRoot,
        preBundled: preBundledForSpecTests,
        leftToTheLinkedBuild: allowedRuntimeDependencyNames(),
        commands: { ...specCommands, ...formalCommands, ...serverPageCommands },
      }),
    ),
    {
      ...inEveryEngine({
        name: "configurator",
        include: configuratorTests,
        commands: memoryCommands,
        preBundled: preBundledForSpecTests,
        leftToTheLinkedBuild: allowedRuntimeDependencyNames(),
      }),
      plugins: [storyControls()],
    },
    ...storiesServers.map((server) => ({
      extends: false as const,
      ...storiesProject(server, storybookConfigDirectory),
    })),
  ].map(inGroup(sequenceGroup.others)),
  inGroup(sequenceGroup.storySpec)({
    extends: true,
    plugins: [storyControls()],
    test: {
      name: "story spec",
      environment: "node",
      include: [storySpec],
      globalSetup: [storyRecordsSetup],
    },
  }),
]
  .map(withPackagesBuiltFirst)
  .map(withUiSdkStrict)
  .map(withBrowserSetups);

type NamedProject = { test?: { name?: unknown; browser?: unknown } };

export function configuredProjectNames(): string[] {
  return projects.flatMap(({ test }: NamedProject) => {
    const name = typeof test?.name === "string" ? test.name : "";
    const browser: unknown = test?.browser;
    const enabled =
      typeof browser === "object" && browser !== null && Reflect.get(browser, "enabled") === true;
    const instances: unknown = enabled ? Reflect.get(browser, "instances") : undefined;
    if (!Array.isArray(instances)) return [name];
    return instances.map(
      (instance: unknown) => `${name} (${String(Reflect.get(Object(instance), "browser"))})`,
    );
  });
}

export default defineConfig({
  plugins: lazyPlugins(() => [solid()]),
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    ignorePatterns: [
      ...filesOwnedByOtherTools,
      ...tablesKeptCompact,
      ...ruleFixtures,
      ...mutationInputsKeptAsWritten,
    ],
  },
  lint: {
    ignorePatterns: [...lintIgnoresOfOtherTools, ...ruleFixtures],
    plugins: ["typescript", "unicorn", "oxc", "import"],
    jsPlugins: [
      { name: "vite-plus", specifier: "vite-plus/oxlint-plugin" },
      { name: "osechi", specifier: join(import.meta.dirname, "scripts/lint/osechi.ts") },
    ],
    ...(await lintSettings()),
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    env: givenToTheTests,
    strictTags: false,
    ...timeouts,
    sequence: { sequencer: ShardSequencer },
    projects,
  },
});
