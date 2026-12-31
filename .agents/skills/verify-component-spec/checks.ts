import { partPatterns, specSections } from "#/scripts/component-parts.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const quickFiles = [
  "packages/core/tests/spec-runner.browser.test.ts",
  "packages/core/tests/spec-format.test.ts",
  "packages/core/tests/spec-types.test.ts",
  "packages/core/tests/spec-registry.test.ts",
  "tests/rules/spec-lint-boundaries.test.ts",
];
const componentFile = "packages/core/tests/component-spec.browser.test.ts";
const runnerFile = "packages/core/tests/spec-runner.browser.test.ts";
const formatFile = "packages/core/tests/spec-format.test.ts";
const registryFile = "packages/core/tests/spec-registry.test.ts";
const lintFile = "tests/rules/spec-lint-boundaries.test.ts";
const componentRun = { tool: "vitest", files: [componentFile] } as const;
const runnerRun = { tool: "vitest", files: [runnerFile] } as const;
const lintRun = { tool: "vitest", files: [lintFile] } as const;
const mostSectionsInOneRun = 40;
const partsBySection = partPatterns(specSections, mostSectionsInOneRun, (names) => `function specs(?: > | )${names}(?: > | )`);

export default skillChecks({
  run: [
    { tool: "vitest", files: quickFiles },
    ...partsBySection.map((testNamePattern) => ({ ...componentRun, testNamePattern })),
    { tool: "check" },
  ],
  breaks: [
    {
      name: "a wrong spec passes when pending",
      why: "A SpecError means the spec itself is wrong and must fail pending and holding entries alike.",
      edits: [{ file: "packages/core/spec/format.ts", replace: "  if (!outcome.passed && outcome.error instanceof SpecError) throw outcome.error;\n", with: "" }],
      steps: [{ run: { tool: "vitest", files: [formatFile] }, expect: { fail: [{ file: formatFile, test: "an error that says the spec is wrong" }] } }],
    },
    {
      name: "Button's default variant changes",
      why: "The written spec pins the public default and the pending entries that depend on it.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: 'const unlistedVariant = "filled";', with: 'const unlistedVariant = "light";' }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, test: 'with no variant the root has data-variant="filled"' }] } }],
    },
    {
      name: "Button drops its default type",
      why: "A native Button must carry type=button by default in the markup the server renders, since the SDK writes it only after the button hydrates.",
      edits: [{ file: "packages/core/src/button-behaviour.ts", replace: '  else if (props.component === "button") attributes.type = "button";\n', with: "" }],
      steps: [{ run: { tool: "vitest", files: ["packages/core/tests/button-server.test.tsx"], seed: 2129404205 }, expect: { fail: [{ file: "packages/core/tests/button-server.test.tsx", test: "a native Button given a type of undefined renders type=button" }] } }],
    },
    {
      name: "Button's radius prop is disconnected",
      why: "The radius prop must write the button radius variable.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      "button-radius": "radius",\n', with: "" }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "the radius variable is set", test: "radius=\"lg\" sets --button-radius on the root" }] } }],
    },
    {
      name: "Button's size prop is disconnected",
      why: "The size prop must write every size variable the spec promises.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      "button-height": () => buttonSizeLengths(props.size).height,\n', with: '      "button-height": () => undefined,\n' }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "follows the size", test: "size=\"lg\" sets --button-height on the root" }] } }],
    },
    {
      name: "Button drops renderRoot",
      why: "renderRoot holds for Button, so the root must be the element renderRoot returns.",
      edits: [
        {
          file: "packages/core/src/Button.tsx",
          replace: "  const Root = dynamic(() => props.renderRoot ?? props.component);",
          with: "  const Root = dynamic(() => props.component);",
        },
      ],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "renderRoot: expected", test: "renderRoot is given the root's props, and the root it returns renders with the root's classes" }] } }],
    },
    {
      name: "the runner drops Solid diagnostics",
      why: "A spec entry must fail on every Solid diagnostic raised while it runs or closes.",
      edits: [{ file: "packages/core/spec/runner.ts", replace: "    const diagnostics = raised();", with: "    const diagnostics: readonly string[] = [];" }],
      steps: [{ run: runnerRun, expect: { fail: [{ file: runnerFile, test: "a Solid diagnostic raised while a test closes" }] } }],
    },
    {
      name: "the fixture store is deep",
      why: "The fixture must mount with a shallow store or Solid reads nested props outside a tracking scope.",
      edits: [{ file: "packages/core/spec/runner.ts", replace: "    { shallow: true },\n", with: "" }],
      steps: [{ run: runnerRun, expect: { fail: [{ file: runnerFile, saying: "STRICT_READ_UNTRACKED", test: "a fixture with a nested object prop mounts without untracked store reads" }] } }],
    },
    {
      name: "only the hash spelling is restricted",
      why: "The lint boundary must refuse every spelling of a restricted module, not only the hash spelling.",
      edits: [
        {
          file: "scripts/lint/settings/restricted-imports.ts",
          replace: "  return [\n    ...new Set([\n      `**/${nameInThePackage}`,\n      `\\\\#/${nameInThePackage}`,\n      `./${afterRoot}`,\n      `../${afterRoot}`,\n      `./${sibling}`,\n      `../${sibling}`,\n    ]),\n  ];",
          with: "  return [`\\\\#/${nameInThePackage}`];",
        },
      ],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "every spelling" }] } }],
    },
    {
      name: "a function spec may import the look reference",
      why: "Function specs must not compare against the visual reference's literal values.",
      edits: [{ file: "scripts/lint/settings/restricted-imports.ts", replace: '    "button-members",\n  ].map(', with: '    "button-members",\n    "look/reference",\n  ].map(' }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "reference's literal values" }] } }],
    },
    {
      name: "spec node modules may open programs",
      why: "A spec module loaded by Node must not become a program opener and bypass the import boundary.",
      edits: [{ file: "scripts/lint/settings/restricted-imports.ts", replace: "patterns: [sourceValues, runnerOnlyInItsTests, lookReference, noBrowserModule],", with: "opensPrograms: true, patterns: [sourceValues, runnerOnlyInItsTests, lookReference, noBrowserModule]," }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "only the program openers' overrides drop the patterns" }] } }],
    },
    {
      name: "spec node modules may import the look reference",
      why: "The reference's literal values must stay restricted to look spec documents.",
      edits: [{ file: "scripts/lint/settings/restricted-imports.ts", replace: "patterns: [sourceValues, runnerOnlyInItsTests, lookReference, noBrowserModule],", with: "patterns: [sourceValues, runnerOnlyInItsTests, noBrowserModule]," }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "reference's literal values" }] } }],
    },
    {
      name: "a function spec names an osechi token",
      why: "A function spec compares behaviour and promises, never a visual token's literal value.",
      edits: [{ file: "packages/core/spec/button-members.ts", replace: '"the radius variable follows the radius"', with: '"the radius variable follows --osechi-radius-lg"' }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "no function spec document or shared suite names a --osechi-* token" }] } }],
    },
    {
      name: "the core program opener may import the runner",
      why: "Only the spec runner's own tests may import the runner and comparison.",
      edits: [{ file: "scripts/lint/settings/restricted-imports.ts", replace: "        \"no-restricted-imports\": restrictedImports({\n          opensPrograms: true,\n          patterns: [runnerOnlyInItsTests],\n        }),", with: "        \"no-restricted-imports\": restrictedImports({\n          opensPrograms: true,\n        })," }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "core-program-opener" }] } }],
    },
    {
      name: "the diagnostics gate is shared",
      why: "Each spec entry must hold the exclusive diagnostics gate so no two tests read the same diagnostics.",
      edits: [{ file: "packages/core/spec/runner.ts", replace: "openSolidDiagnosticsGate({ exclusive: true })", with: "openSolidDiagnosticsGate()" }],
      steps: [{ run: runnerRun, expect: { fail: [{ file: runnerFile, test: "exclusive diagnostics gate" }] } }],
    },
    {
      name: "the scope discards closing diagnostics",
      why: "Diagnostics raised while a spec closes must still fail the entry.",
      edits: [{ file: "packages/core/spec/runner.ts", replace: "await runCleanups(task.name, cleanups, gate.finishDescribed);", with: "await runCleanups(task.name, cleanups, () => (gate.finishDescribed(), []));" }],
      steps: [{ run: { tool: "vitest", files: [runnerFile] }, expect: { fail: [{ file: runnerFile, test: "an entry that raises a Solid diagnostic it does not allow fails" }] } }],
    },
    {
      name: "a waiting entry names the wrong gap item",
      why: "Every parity-gap item must be waited on by the entry that names it.",
      edits: [{ file: "packages/core/spec/Overlay.ts", replace: 'until: "Overlay 1",', with: 'until: "step 14",' }],
      steps: [{ run: { tool: "vitest", files: [registryFile] }, expect: { fail: [{ file: registryFile, test: "every parity-gap item" }] } }],
    },
    {
      name: "a prop entry is labelled behaviour",
      why: "The registry must promise every public prop through an entry labelled as that prop.",
      edits: [
        { file: "packages/core/spec/Button.ts", replace: 'root",\n    about: "prop fullWidth",', with: 'root",\n    about: "behaviour",' },
        { file: "packages/core/spec/Button.ts", replace: 'counted",\n    about: "prop fullWidth",', with: 'counted",\n    about: "behaviour",' },
      ],
      steps: [
        { run: { tool: "check" }, expect: { fail: [{ file: "packages/core/spec/Button.ts", saying: "'\"behaviour\"' is not assignable to type 'About" }] } },
        { run: { tool: "vitest", files: [registryFile] }, expect: { fail: [{ file: registryFile, test: "every prop, part, variable and export" }] } },
      ],
    },
    {
      name: "the link fixture copies props without Solid",
      why: "The shared fixture must spread props through Solid's tracking helper, not copy them outside a scope.",
      edits: [
        {
          file: "packages/core/spec/runner.ts",
          replace: '  spread(link, [props, { href: "#test-link" }]);',
          with: '  for (const [name, value] of Object.entries(props)) {\n    if (typeof value === "string") link.setAttribute(name, value);\n  }\n  link.setAttribute("href", "#test-link");',
        },
      ],
      steps: [{ run: runnerRun, expect: { fail: [{ file: runnerFile, test: "renders a link through Solid's tracking spread" }] } }],
    },
    {
      name: "coveredBy points at another covered row",
      why: "A coveredBy row must name a section that owns a function spec, not another alias.",
      edits: [{ file: "packages/core/spec/registry/Tabs.ts", replace: '  TabsList: { coveredBy: "Tabs" },', with: '  TabsList: { coveredBy: "TabsPanel" },' }],
      steps: [{ run: { tool: "vitest", files: [registryFile] }, expect: { fail: [{ file: registryFile, test: "every coveredBy row" }] } }],
    },
  ],
});
