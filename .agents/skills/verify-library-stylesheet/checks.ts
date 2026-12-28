import { skillChecks } from "#/scripts/skill-checks.ts";

const quickFiles = [
  "packages/core/tests/stylesheet-properties.test.ts",
  "packages/core/tests/build-output.test.ts",
  "packages/core/tests/style-prop-output.test.ts",
  "packages/core/tests/short-class-names.test.ts",
  "packages/core/tests/component-stylesheets.test.ts",
  "packages/core/tests/page-rules.test.ts",
  "apps/playground/tests/behaviour-seam.test.ts",
  "apps/playground/tests/font-family.test.ts",
  "packages/core/tests/font-family.browser.test.tsx",
];

const layerLawFiles = [
  "packages/core/tests/stylesheet-properties.test.ts",
  "packages/core/tests/build-output.test.ts",
  "apps/playground/tests/behaviour-seam.test.ts",
];

export default skillChecks({
  run: [
    { tool: "vitest", files: quickFiles, seed: 1953358219 },
    {
      tool: "e2e",
      files: ["apps/playground/tests/behaviour-seam.e2e.ts", "apps/playground/tests/font-family.e2e.ts"],
    },
  ],
  breaks: [
    {
      name: "the library layer precedes the SDK layer",
      why: "A consumer must be able to override the library, and the library must override the SDK's hidden rule only through the cascade order the contract states.",
      edits: [
        {
          file: "packages/core/src/layers.ts",
          replace: "const outerLayers = [behaviourSdkLayer, libraryCascadeLayer] as const;",
          with: "const outerLayers = [libraryCascadeLayer, behaviourSdkLayer] as const;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: layerLawFiles, seed: 1953358219 },
          expect: {
            fail: [
              { file: "packages/core/tests/stylesheet-properties.test.ts", test: "the stylesheet orders the behaviour SDK's layer first" },
              { file: "packages/core/tests/build-output.test.ts", test: "the stylesheet first orders the behaviour SDK's layer before the library's" },
              { file: "apps/playground/tests/behaviour-seam.test.ts", test: "the page adds no style but the library's own" },
            ],
          },
        },
        {
          run: { tool: "e2e", files: ["apps/playground/tests/behaviour-seam.e2e.ts"] },
          expect: { fail: [{ file: "apps/playground/tests/behaviour-seam.e2e.ts", test: "the linked stylesheet orders the SDK's layer before the library's" }] },
        },
      ],
    },
    {
      name: "a component's stylesheet leaves out the components it is made of",
      why: "An app that imports the base and one file for each component it names must see each of them whole.",
      edits: [
        {
          file: "packages/core/component-stylesheets.mjs",
          replace: "      if (scripts.has(imported)) reached.add(imported);",
          with: "      if (scripts.has(imported) && !imported.endsWith(\".jsx\")) reached.add(imported);",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/component-stylesheets.test.ts"], seed: 1953358219 },
          expect: {
            fail: [
              {
                file: "packages/core/tests/component-stylesheets.test.ts",
                test: "the base and the stylesheet of TextInput hold every rule for each class it renders",
              },
            ],
          },
        },
      ],
    },
  ],
});
