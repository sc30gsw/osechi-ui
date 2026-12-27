import "#/scripts/supported-node.ts";
import solid from "@solidjs/vite-plugin";
import { defineConfig, lazyPlugins } from "vite-plus";
import type { BrowserCommand } from "vite-plus/test/node";
import { join } from "node:path";
import { storiesProject } from "#/apps/storybook/stories-project.ts";
import { storiesServers } from "#/apps/storybook/tests/support/test-servers.ts";
import { browserInEveryEngine } from "#/scripts/browser-instances.ts";
import { kernelModules } from "#/scripts/formal-verification.ts";
import { waitingForTouch } from "#/scripts/lint/waiting-for-touch.ts";
import { allowedRuntimeDependencyNames } from "#/scripts/runtime-dependencies.ts";
import { ShardSequencer } from "#/scripts/shard-sequencer.ts";
import { storyControls } from "#/scripts/story-controls.ts";
import {
  fullscreenRefused,
  nodeTestFiles,
  packagesBuiltFirst,
  pointerAway,
  uiSdkStrict,
} from "#/tests/support/project-setups.ts";
import { runsVariable } from "#/tests/support/property-runs.ts";
import { seedNotice, seedVariable } from "#/tests/support/property-seed.ts";
import { anyFreePort } from "#/tests/support/server-process.ts";
import { specCommands } from "#/packages/core/spec/commands.ts";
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
const e2eModules = [
  "**/*.e2e.ts",
  "apps/playground/tests/support/e2e-playground.ts",
  "apps/playground/tests/support/readiness.ts",
  "apps/playground/tests/support/targets.ts",
  "tests/support/console-recorder.ts",
  "tests/support/development-diagnostics-service.ts",
  "tests/support/development-e2e-config.ts",
  "tests/support/e2e-files.ts",
  "e2e.dev.config.ts",
  "e2e.agents.config.ts",
  "e2e.storybook.config.ts",
  "e2e.stylex.config.ts",
];
const ruleFixtures = ["tests/fixtures/**"];
const productSources = ["packages/*/src/**", "apps/*/src/**"];
const mutationInputsKeptAsWritten = ["apps/storybook/fixtures/mutation-inputs/**"];
const storySpec = "apps/storybook/tests/story-spec.test.ts";
const storyRecordsSetup = "apps/storybook/story-records-command.ts";
const browserTests =
  "packages/{carousel,dropzone,form,modals,primitives}/tests/**/*.browser.test.{ts,tsx}";
const fullscreenTests = "packages/primitives/tests/create-fullscreen-*.browser.test.ts";
const configuratorTests = "apps/configurator/tests/**/*.browser.test.{ts,tsx}";
const specRoot = join(import.meta.dirname, "packages/core");
const specTestsInTheirRoot = "tests/**/*.browser.test.{ts,tsx}";
const specTests = `packages/core/${specTestsInTheirRoot}`;
const checkerRules = "tests/rules/**/*.test.ts";
const coreProgramOpener = "packages/core/tests/built-library.ts";
const workspaceProgramOpeners = ["tests/rules/**", "tests/support/**", "scripts/**"];
const programOpeners = [...workspaceProgramOpeners, coreProgramOpener];
const storybookConfigDirectory = join(import.meta.dirname, "apps/storybook/.storybook");
const preBundledForBrowserTests = ["axe-core", "fast-check", "vite-plus/test/browser"];
const preBundledForSpecTests = [
  "@stylexjs/stylex",
  "axe-core",
  "fast-check",
  "vite-plus/test/browser",
];
const propertyRunner = "tests/support/properties.ts";
const programModules = [
  "**/scripts/syntax.ts",
  "**/scripts/syntax/program.ts",
  "#/scripts/syntax.ts",
  "#/scripts/syntax/program.ts",
];
const openProgramsInTheRules = `Open a TypeScript program only in a test under tests/rules, which the rules project runs before every browser engine, or in a module under ${programOpeners.slice(1).join(", ")}.`;

const functionSpecDocuments = ["packages/core/spec/[A-Z]*.ts", "packages/core/spec/foundations.ts"];
const lookSpecDocuments = [
  "packages/core/spec/look/[A-Z]*.ts",
  "packages/core/spec/look/foundations.ts",
];
const specNodeModules = [
  "format",
  "collected",
  "gaps",
  "gaps/*",
  "registry",
  "registry/*",
  "shared",
  "system-props",
  "input-members",
  "date-list-members",
  "field-members",
  "button-members",
  "inline-icon-members",
  "inline-group-members",
  "inline-toggle-members",
  "checkbox-*",
  "switch-*",
  "radio-*",
  "inline-control-members",
  "inline-control-readings",
  "inline-field-members",
  "modal-*",
  "carousel-slide",
  "dropzone-*",
  "fixtures",
  "commands",
  "look/reference",
].map((module) => `packages/core/spec/${module}.ts`);
const sharedLookModule = "packages/core/spec/look/button-family.ts";
const specRunnerModuleNames = ["spec/runner.ts", "spec/computed.ts"];
const specRunnerModules = specRunnerModuleNames.map((name) => `packages/core/${name}`);
const specRunnerImporters = [
  "packages/core/tests/component-spec.browser.test.ts",
  "packages/core/tests/visual-spec.browser.test.ts",
  "packages/core/tests/spec-runner.browser.test.ts",
];

function inEverySpelling(nameInThePackage: string): string[] {
  const afterRoot = nameInThePackage.slice(nameInThePackage.indexOf("/") + 1);
  const sibling = nameInThePackage.slice(nameInThePackage.lastIndexOf("/") + 1);
  return [
    ...new Set([
      `**/${nameInThePackage}`,
      `\\#/${nameInThePackage}`,
      `./${afterRoot}`,
      `../${afterRoot}`,
      `./${sibling}`,
      `../${sibling}`,
    ]),
  ];
}

const functionSpecDocumentImports = [
  "vite-plus/test",
  ...[
    "format",
    "fixtures",
    "shared",
    "gaps",
    "system-props",
    "inline-icon-members",
    "inline-group-members",
    "inline-toggle-members",
    "inline-control-members",
    "inline-control-readings",
    "inline-field-members",
    "input-members",
    "date-list-members",
    "field-members",
    "button-members",
  ].map((module) => `\\#/spec/${module}.ts`),
  "\\#/spec/checkbox-*.ts",
  "\\#/spec/switch-*.ts",
  "\\#/spec/radio-*.ts",
  "\\#/spec/modal-*.ts",
  "\\#/spec/popover-*.ts",
  "\\#/spec/carousel-slide.ts",
  "\\#/spec/dropzone-*.ts",
];
const lookSpecDocumentImports = [
  ...functionSpecDocumentImports,
  "\\#/spec/look/reference.ts",
  "\\#/spec/look/button-family.ts",
];
const specBrowserModules = [
  "@solidjs/web",
  "axe-core",
  "solid-js",
  "vite-plus/test/browser",
  ...[...specRunnerModuleNames, "spec/commands.ts"].flatMap(inEverySpelling),
];
const lookReference = {
  group: inEverySpelling("spec/look/reference.ts"),
  message:
    "Only a look spec document under packages/core/spec/look imports the reference's literal values.",
};
const noBrowserModule = {
  group: specBrowserModules,
  message: "A spec module that Node loads imports no browser module.",
};
const sourceValues = {
  regex: "^(#/|\\./|(\\.\\./)+)src/|(^|/)core/src/",
  allowTypeImports: true,
  message:
    "A spec module takes only types from packages/core/src; the runner reaches the library through packages/core/dist.",
};
const runnerOnlyInItsTests = {
  group: specRunnerModuleNames.flatMap(inEverySpelling),
  message: `Only ${specRunnerImporters.join(", ")} import the spec runner and its comparison.`,
};

const librarySourcesFromAnApp = {
  regex: "(^|/)packages/[^/]+/(src|dist)(/|$)",
  message:
    "An app takes a library by its package name, such as @osechi/core, as a user of the library does.",
};

const kernelStaysPure =
  "A formal kernel answers only from its arguments, as its TLA+ model does. Pass in what it reads, a time as a number.";
const globalsNoKernelReads = ["Date", "globalThis"].map((name) => ({
  name,
  message: kernelStaysPure,
}));
const randomnessNoKernelReads = { object: "Math", property: "random", message: kernelStaysPure };

const openProgramsOnlyInTheirOwn = {
  group: programModules,
  importNames: ["openProgram"],
  message: openProgramsInTheRules,
};
type RestrictedPath = {
  name: string;
  allowImportNames?: string[];
  message: string;
};
type RestrictedPattern = {
  group?: string[];
  regex?: string;
  importNames?: string[];
  allowTypeImports?: boolean;
  message: string;
};
type ImportsRestricted = {
  paths?: RestrictedPath[];
  patterns?: RestrictedPattern[];
  opensPrograms?: boolean;
};
type ImportRestrictions = ["error", { paths: RestrictedPath[]; patterns: RestrictedPattern[] }];

function specDocumentImports(imports: readonly string[], why: string): ImportRestrictions {
  return restrictedImports({
    paths: [
      {
        name: "vite-plus/test",
        allowImportNames: ["expect", "vi"],
        message: "A spec document takes only expect and vi from vite-plus/test.",
      },
    ],
    patterns: [
      {
        group: ["*", ...imports.map((module) => `!${module}`)],
        message: `${why} imports only ${imports.join(", ").replaceAll("\\", "")}.`,
      },
    ],
  });
}

const restrictedPatterns: RestrictedPattern[] = [openProgramsOnlyInTheirOwn];

function restrictedImports({
  paths = [],
  patterns = [],
  opensPrograms = false,
}: ImportsRestricted): ImportRestrictions {
  return [
    "error",
    {
      paths,
      patterns: [...(opensPrograms ? [] : restrictedPatterns), ...patterns],
    },
  ];
}

const propertyVariables = {
  [seedVariable]: process.env[seedVariable] ?? "",
  [runsVariable]: process.env[runsVariable] ?? "",
};
const seedNoticeShown = `${seedVariable}_NOTICE_SHOWN`;
const seedNoticeText = seedNotice(process.env[seedVariable]);
if (seedNoticeText !== undefined && process.env[seedNoticeShown] === undefined) {
  process.env[seedNoticeShown] = "yes";
  process.stderr.write(`${seedNoticeText}\n`);
}

const sequenceGroup = { browser: 1, fullscreen: 2, others: 3, storySpec: 4 } as const;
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
  return withSetups(project, [pointerAway, ...(sharesItsBrowser ? [fullscreenRefused] : [])]);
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
      env: propertyVariables,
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
      include: [checkerRules],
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
  ...[
    {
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
          checkerRules,
          storySpec,
        ],
        globalSetup: ["tests/support/global-setup.ts"],
        setupFiles: [
          "apps/playground/tests/support/console-check.ts",
          "tests/support/solid-diagnostics-check.ts",
        ],
      },
    },
    withoutRefresh(
      inEveryEngine({
        name: "component spec",
        root: specRoot,
        include: specTestsInTheirRoot,
        preBundled: preBundledForSpecTests,
        leftToTheLinkedBuild: allowedRuntimeDependencyNames(),
        commands: { ...specCommands, ...formalCommands },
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
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      eqeqeq: "error",
      "no-var": "error",
      "prefer-const": "error",
      "no-console": "error",
      "no-else-return": "error",
      "func-style": ["error", "declaration", { allowArrowFunctions: true }],
      "typescript/consistent-type-imports": "error",
      "typescript/no-deprecated": [
        "error",
        {
          allow: [
            {
              from: "lib",
              name: ["addListener", "event", "execCommand", "keyCode", "removeListener", "write"],
            },
            { from: "package", package: "@solidjs/signals", name: "createTrackedEffect" },
          ],
        },
      ],
      "typescript/no-explicit-any": "error",
      "typescript/no-non-null-assertion": "error",
      "import/no-default-export": "error",
      "import/no-duplicates": "error",
      "unicorn/no-array-for-each": "error",
      "no-restricted-imports": restrictedImports({}),
      "osechi/no-dropped-component-ref": "error",
      "osechi/no-fast-check-runner": "error",
    },
    overrides: [
      {
        files: productSources,
        rules: {
          "osechi/no-dir-pseudo-class": "error",
          "osechi/no-effect-writes-signal": "error",
          "osechi/no-module-scope-jsx": "error",
          "osechi/no-module-scope-reactive": "error",
          "osechi/no-module-scope-let": "error",
          "osechi/no-prop-seeded-state": "error",
          "osechi/no-browser-global-in-render": "error",
          "osechi/no-signal-write-in-component-body": "error",
          "osechi/no-augment-solid-js": "error",
          "osechi/no-nondeterminism-in-render": "error",
        },
      },
      {
        files: ["packages/*/src/**"],
        rules: {
          "osechi/no-hover-without-mouse": "error",
          "osechi/no-tap-highlight": "error",
        },
      },
      {
        files: waitingForTouch,
        rules: {
          "osechi/no-hover-without-mouse": "off",
          "osechi/no-tap-highlight": "off",
        },
      },
      {
        files: ["apps/*/src/main.tsx"],
        rules: { "osechi/no-browser-global-in-render": "off" },
      },
      {
        files: ["apps/*/src/**"],
        rules: {
          "no-restricted-imports": restrictedImports({ patterns: [librarySourcesFromAnApp] }),
        },
      },
      {
        files: [...kernelModules],
        rules: {
          "no-undef": "error",
          "no-restricted-globals": ["error", ...globalsNoKernelReads],
          "no-restricted-properties": ["error", randomnessNoKernelReads],
        },
      },
      {
        files: ["packages/core/**"],
        rules: {
          "no-restricted-imports": restrictedImports({ patterns: [runnerOnlyInItsTests] }),
        },
      },
      {
        files: [...functionSpecDocuments],
        rules: {
          "no-restricted-imports": specDocumentImports(
            functionSpecDocumentImports,
            "A function spec compares no value with the reference's literal, which the look spec under packages/core/spec/look holds, so a function spec document",
          ),
        },
      },
      {
        files: [...lookSpecDocuments],
        rules: {
          "no-restricted-imports": specDocumentImports(
            lookSpecDocumentImports,
            "A look spec document",
          ),
        },
      },
      {
        files: [...specNodeModules],
        rules: {
          "no-restricted-imports": restrictedImports({
            patterns: [sourceValues, runnerOnlyInItsTests, lookReference, noBrowserModule],
          }),
        },
      },
      {
        files: [sharedLookModule],
        rules: {
          "no-restricted-imports": restrictedImports({
            patterns: [sourceValues, runnerOnlyInItsTests, noBrowserModule],
          }),
        },
      },
      {
        files: [...specRunnerModules],
        rules: {
          "no-restricted-imports": restrictedImports({ patterns: [sourceValues] }),
        },
      },
      {
        files: [...specRunnerImporters],
        rules: {
          "no-restricted-imports": restrictedImports({}),
        },
      },
      {
        files: [...workspaceProgramOpeners],
        rules: {
          "no-restricted-imports": restrictedImports({ opensPrograms: true }),
        },
      },
      {
        files: [coreProgramOpener],
        rules: {
          "no-restricted-imports": restrictedImports({
            opensPrograms: true,
            patterns: [runnerOnlyInItsTests],
          }),
        },
      },
      {
        files: [propertyRunner],
        rules: { "osechi/no-fast-check-runner": "off" },
      },
      {
        files: ["packages/core/{spec,tests}/**"],
        rules: { "osechi/no-timed-wait": "error" },
      },
      {
        files: [
          "packages/core/tests/aria-attribute-values.test.tsx",
          "packages/core/tests/streaming.test.tsx",
        ],
        rules: { "osechi/no-timed-wait": "off" },
      },
      {
        files: ["scripts/**", "packages/*/build.mjs"],
        rules: { "no-console": "off" },
      },
      {
        files: [
          "packages/core/src/development-warning.ts",
          "packages/primitives/src/internal-storage.ts",
        ],
        rules: { "no-console": ["error", { allow: ["warn"] }] },
      },
      {
        files: ["packages/primitives/src/create-logger.ts"],
        rules: { "no-console": ["error", { allow: ["log"] }] },
      },
      {
        files: [
          "vite.config.ts",
          "e2e.config.ts",
          "e2e.dev.config.ts",
          "e2e.agents.config.ts",
          "e2e.storybook.config.ts",
          ".source/workflows/*.ts",
          ".agents/skills/*/checks.ts",
          "e2e.stylex.config.ts",
          "apps/*/vite.config.ts",
          "apps/*/src/App.tsx",
          "apps/playground/src/Document.tsx",
          "apps/playground/src/middleware.ts",
          "apps/storybook/**/vite.config.ts",
          "apps/storybook/**/.storybook/*.ts",
          "apps/storybook/**/*.stories.tsx",
          "apps/storybook/tests/support/story-reporter.ts",
          "scripts/lint/osechi.ts",
          "stryker.config.mjs",
          "scripts/observed-tests-reporter.ts",
        ],
        rules: { "import/no-default-export": "off" },
      },
      {
        files: e2eModules,
        rules: {
          "import/extensions": ["error", "always", { ignorePackages: true }],
          "import/no-duplicates": ["error", { preferInline: true }],
        },
      },
    ],
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    env: propertyVariables,
    strictTags: false,
    ...timeouts,
    sequence: { sequencer: ShardSequencer },
    projects,
  },
});
