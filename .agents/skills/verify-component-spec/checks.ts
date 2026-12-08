import { skillChecks } from "#/scripts/skill-checks.ts";

const quickFiles = [
  "packages/core/tests/component-spec.browser.test.ts",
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

export default skillChecks({
  run: [{ tool: "vitest", files: quickFiles }, { tool: "check" }],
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
      name: "the orange alias lands",
      why: "A pending entry that starts holding must fail until its status is updated.",
      edits: [{ file: "packages/core/src/color-table.ts", replace: '  orange: "yellow",\n', with: "" }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "now holds: mark it holds", test: "orange is a palette of its own: a filled orange Button is not painted as a yellow one" }] } }],
    },
    {
      name: "Button's radius prop is disconnected",
      why: "The radius prop must write the button radius variable.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      "button-radius": "radius",\n', with: "" }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "--button-radius follows the radius", test: "radius=\"lg\" sets --button-radius on the root" }] } }],
    },
    {
      name: "Button's size prop is disconnected",
      why: "The size prop must write every size variable the spec promises.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      "button-fz": "size",\n      "button-height": "size",\n      "button-padding-x": "size",\n', with: "" }],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "follows the size", test: "size=\"lg\" sets --button-height on the root" }] } }],
    },
    {
      name: "a component honours renderRoot early",
      why: "renderRoot is still pending and must fail for its pinned reason until foundations 7 lands.",
      edits: [
        {
          file: "packages/core/src/Button.tsx",
          replace: "  const Root = dynamic(() => props.component);\n  return <Root {...root} />;",
          with: '  const Root = dynamic(() => props.component);\n  const renderRoot = Reflect.get(rawProps, "renderRoot");\n  if (typeof renderRoot === "function") return renderRoot({});\n  return <Root {...root} />;',
        },
      ],
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "is pending until foundations 7", test: "renderRoot is given the root's props, and the root it returns renders with the root's classes" }] } }],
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
      steps: [{ run: componentRun, expect: { fail: [{ file: componentFile, saying: "STRICT_READ_UNTRACKED", test: "attributes puts data-test-id on each of root, inner, label, loader, section" }] } }],
    },
    {
      name: "only the hash spelling is restricted",
      why: "The lint boundary must refuse every spelling of a restricted module, not only the hash spelling.",
      edits: [
        {
          file: "vite.config.ts",
          replace: "  return [\n    ...new Set([\n      `**/${nameInThePackage}`,\n      `\\\\#/${nameInThePackage}`,\n      `./${afterRoot}`,\n      `../${afterRoot}`,\n      `./${sibling}`,\n      `../${sibling}`,\n    ]),\n  ];",
          with: "  return [`\\\\#/${nameInThePackage}`];",
        },
      ],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "every spelling" }] } }],
    },
    {
      name: "a function spec may import the look reference",
      why: "Function specs must not compare against the visual reference's literal values.",
      edits: [{ file: "vite.config.ts", replace: '...["format", "fixtures", "shared", "gaps"].map((module) => `\\\\#/spec/${module}.ts`),', with: '...["format", "fixtures", "shared", "gaps", "look/reference"].map((module) => `\\\\#/spec/${module}.ts`),' }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "reference's literal values" }] } }],
    },
    {
      name: "spec node modules may open programs",
      why: "A spec module loaded by Node must not become a program opener and bypass the import boundary.",
      edits: [{ file: "vite.config.ts", replace: "          \"no-restricted-imports\": restrictedImports({\n            patterns: [\n              sourceValues,", with: "          \"no-restricted-imports\": restrictedImports({\n            opensPrograms: true,\n            patterns: [\n              sourceValues," }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "no override drops the paths the root rule restricts" }] } }],
    },
    {
      name: "spec node modules may import the look reference",
      why: "The reference's literal values must stay restricted to look spec documents.",
      edits: [{ file: "vite.config.ts", replace: "              lookReference,\n", with: "" }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "reference's literal values" }] } }],
    },
    {
      name: "a function spec names a solix token",
      why: "A function spec compares behaviour and promises, never a visual token's literal value.",
      edits: [{ file: "packages/core/spec/Button.ts", replace: '"--button-radius follows the radius"', with: '"--button-radius follows --solix-radius-lg"' }],
      steps: [{ run: lintRun, expect: { fail: [{ file: lintFile, test: "no function spec document or shared suite names a --solix-* token" }] } }],
    },
    {
      name: "the core program opener may import the runner",
      why: "Only the spec runner's own tests may import the runner and comparison.",
      edits: [{ file: "vite.config.ts", replace: "          \"no-restricted-imports\": restrictedImports({\n            opensPrograms: true,\n            patterns: [runnerOnlyInItsTests],\n          }),", with: "          \"no-restricted-imports\": restrictedImports({\n            opensPrograms: true,\n          })," }],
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
      steps: [{ run: { tool: "vitest", files: [runnerFile, componentFile] }, expect: { fail: [{ file: runnerFile, test: "an entry that raises a Solid diagnostic it does not allow fails" }] } }],
    },
    {
      name: "a waiting entry names the wrong gap item",
      why: "Every parity-gap item must be waited on by the entry that names it.",
      edits: [{ file: "packages/core/spec/Button.ts", replace: 'until: "Button 20",', with: 'until: "Button 17",' }],
      steps: [{ run: { tool: "vitest", files: [registryFile] }, expect: { fail: [{ file: registryFile, test: "every parity-gap item" }] } }],
    },
    {
      name: "a prop entry is labelled behaviour",
      why: "The registry must promise every public prop through an entry labelled as that prop.",
      edits: [{ file: "packages/core/spec/Button.ts", replace: 'about: "prop fullWidth",', with: 'about: "behaviour",' }],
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
      edits: [{ file: "packages/core/spec/registry.ts", replace: '  TabsList: { coveredBy: "Tabs" },', with: '  TabsList: { coveredBy: "TabsPanel" },' }],
      steps: [{ run: { tool: "vitest", files: [registryFile] }, expect: { fail: [{ file: registryFile, test: "every coveredBy row" }] } }],
    },
  ],
});
