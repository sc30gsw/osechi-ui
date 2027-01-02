import type { LintSettings } from "#/scripts/lint/settings.ts";

const coreProgramOpener = "packages/core/tests/built-library.ts";
const workspaceProgramOpeners = ["tests/rules/**", "tests/support/**", "scripts/**"];
const programOpeners = [...workspaceProgramOpeners, coreProgramOpener];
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
  "calendar-lists",
  "calendar-pages",
  "picker-input-members",
  "picker-members",
  "field-members",
  "button-members",
  "inline-icon-members",
  "inline-group-members",
  "inline-toggle-members",
  "checkbox-*",
  "combobox-*",
  "switch-*",
  "radio-*",
  "inline-control-members",
  "inline-control-readings",
  "inline-field-members",
  "refused-children",
  "menu-*",
  "modal-*",
  "dialog-members",
  "drawer-*",
  "hover-card-*",
  "table-*",
  "carousel-slide",
  "dropzone-*",
  "slider-*",
  "timer-clock",
  "tree-*",
  "fixtures",
  "commands",
  "look/reference",
].map((module) => `packages/core/spec/${module}.ts`);
const sharedLookModules = ["button-family", "inline-card", "picker-presets"].map(
  (module) => `packages/core/spec/look/${module}.ts`,
);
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
    "calendar-lists",
    "calendar-pages",
    "picker-input-members",
    "picker-members",
    "field-members",
    "button-members",
  ].map((module) => `\\#/spec/${module}.ts`),
  "\\#/spec/checkbox-*.ts",
  "\\#/spec/combobox-*.ts",
  "\\#/spec/switch-*.ts",
  "\\#/spec/table-*.ts",
  "\\#/spec/accordion-*.ts",
  "\\#/spec/radio-*.ts",
  "\\#/spec/hover-card-*.ts",
  "\\#/spec/menu-*.ts",
  "\\#/spec/menubar-*.ts",
  "\\#/spec/modal-*.ts",
  "\\#/spec/dialog-members.ts",
  "\\#/spec/drawer-*.ts",
  "\\#/spec/popover-*.ts",
  "\\#/spec/pin-input-*.ts",
  "\\#/spec/tooltip-*.ts",
  "\\#/spec/carousel-slide.ts",
  "\\#/spec/color-slider-members.ts",
  "\\#/spec/thumb-contrast.ts",
  "\\#/spec/dropzone-*.ts",
  "\\#/spec/slider-*.ts",
  "\\#/spec/data-grid-*.ts",
  "\\#/spec/timer-clock.ts",
  "\\#/spec/tour-*.ts",
  "\\#/spec/tree-*.ts",
];
const lookSpecDocumentImports = [
  ...functionSpecDocumentImports,
  "\\#/spec/look/reference.ts",
  "\\#/spec/look/button-family.ts",
  "\\#/spec/look/color-slider.ts",
  "\\#/spec/look/picker-presets.ts",
  "\\#/spec/look/picker-input-looks.ts",
  "\\#/spec/look/inline-card.ts",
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

const everyTableFeature = {
  group: ["@tanstack/table-core"],
  importNames: ["aggregationFns", "filterFns", "sortFns", "stockFeatures"],
  message:
    "It puts every feature or function of the table in each app. Export by name from packages/data-grid/src/internal-table-core.ts the ones that the grid uses, and register them in internal-features.ts.",
};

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

export const settings: LintSettings = {
  rules: {
    "no-restricted-imports": restrictedImports({}),
  },
  overrides: [
    {
      files: ["apps/*/src/**"],
      rules: {
        "no-restricted-imports": restrictedImports({ patterns: [librarySourcesFromAnApp] }),
      },
    },
    {
      files: ["packages/data-grid/**"],
      rules: {
        "no-restricted-imports": restrictedImports({ patterns: [everyTableFeature] }),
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
      files: sharedLookModules,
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
  ],
};
