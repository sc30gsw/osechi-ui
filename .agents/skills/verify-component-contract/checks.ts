import { skillChecks } from "#/scripts/skill-checks.ts";

const componentTests = [
  "packages/core/tests/box.test.tsx",
  "packages/core/tests/carried-consumer-wins.test.tsx",
  "packages/core/tests/color-scheme.test.tsx",
  "packages/core/tests/colors.test.tsx",
  "packages/core/tests/component-contract.test.tsx",
  "packages/core/tests/headless.test.tsx",
  "packages/core/tests/layout.test.tsx",
  "packages/core/tests/nullish-keeps-own.test.tsx",
  "packages/core/tests/osechi-provider.test.tsx",
  "packages/core/tests/streaming.test.tsx",
  "packages/core/tests/style-string.test.tsx",
  "packages/core/tests/tabs-sdk-requests.browser.test.tsx",
  "packages/core/tests/tabs.test.tsx",
  "packages/core/tests/ui-sdk-agent.browser.test.tsx",
  "packages/core/tests/ui-sdk-cancel.browser.test.tsx",
  "packages/core/tests/ui-sdk-indicator.browser.test.tsx",
  "packages/core/tests/ui-sdk-strict.browser.test.tsx",
  "packages/core/tests/ui-sdk-strict.test.tsx",
];

export default skillChecks({
  run: [{ tool: "vitest", files: componentTests, seed: -413326733 }],
  breaks: [
    {
      name: "Box drops its root props",
      why: "Every consumer class, attribute, style prop and part override must reach the root element the component renders.",
      edits: [
        {
          file: "packages/core/src/Box.tsx",
          replace: "  return <Root {...root} />;",
          with: "  return <Root />;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: componentTests, seed: -413326733 },
          expect: {
            fail: [
              { file: "packages/core/tests/component-contract.test.tsx", test: "Box starts its root with exactly the classes of its compiled root styles" },
              { file: "packages/core/tests/box.test.tsx", test: "Box: a responsive value sets its base and each breakpoint it names" },
              { file: "packages/core/tests/colors.test.tsx", test: "the colour style props resolve a palette, its shade and the primary the way color does" },
            ],
            othersPass: true,
          },
        },
      ],
    },
    {
      name: "a carried part puts the carrier's consumer props under its own theme entry",
      why: "A consumer's styles, vars and classes on Modal, Modal.Root, Tabs or Accordion must beat a theme entry keyed by the carried export, such as ModalContent.",
      edits: [
        {
          file: "packages/core/src/part-sources.ts",
          replace:
            "    ...(as === undefined ? [] : [themeSource(as.component, as.as, as.from, as.theme)]),\n    themeSource(component, name, props, theme),\n    ...(as === undefined ? [] : [givenSource(as.from, as.as, as.theme)]),\n    givenSource(props, name, theme),",
          with: "    ...(as === undefined\n      ? []\n      : [\n          themeSource(as.component, as.as, as.from, as.theme),\n          givenSource(as.from, as.as, as.theme),\n        ]),\n    themeSource(component, name, props, theme),\n    givenSource(props, name, theme),",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/carried-consumer-wins.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/carried-consumer-wins.test.tsx",
                test: "a consumer's styles, vars and classes on Modal or Modal.Root beat a theme entry for ModalContent",
              },
              {
                file: "packages/core/tests/carried-consumer-wins.test.tsx",
                test: "a consumer's styles, vars and classes on Tabs beat a theme entry for TabsTab",
              },
              {
                file: "packages/core/tests/carried-consumer-wins.test.tsx",
                test: "a consumer's styles, vars and classes on Accordion beat a theme entry for AccordionItem",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a Grid leaves out the rules of its columns",
      why: "A container Grid must write the rules for every variable its columns place at every width, whatever the columns place, so a column that waits, errors or arrives later still finds its rules in the page.",
      edits: [
        {
          file: "packages/core/src/query-container.ts",
          replace:
            "  return queries.widths.flatMap((_, slot) => names.map((name): Used => [name, slot]));",
          with: "  return [];",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/layout.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/layout.test.tsx",
                test: "every class a container Grid's column places has its rules in the page",
              },
            ],
          },
        },
        {
          run: { tool: "vitest", files: ["packages/core/tests/streaming.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/streaming.test.tsx",
                test: "a container Grid writes its rules once, in the shell",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a Grid column writes rules of its own",
      why: "A container Grid is the one owner of its columns' rules, so a column must render no style element of its own.",
      edits: [
        {
          file: "packages/core/src/GridCol.tsx",
          replace: 'import { useGrid } from "#/src/grid-context.ts";\n',
          with: 'import { useGrid } from "#/src/grid-context.ts";\nimport { LibraryStyle } from "#/src/library-style.tsx";\n',
        },
        {
          file: "packages/core/src/GridCol.tsx",
          replace: "  return <div {...root} />;",
          with: '  return (\n    <>\n      <LibraryStyle of="grid-col" css="" />\n      <div {...root} />\n    </>\n  );',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/layout.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/layout.test.tsx",
                test: "a container grid with 12 columns writes each rule once",
              },
            ],
          },
        },
        {
          run: { tool: "vitest", files: ["packages/core/tests/streaming.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/streaming.test.tsx",
                test: "a container Grid writes its rules once, in the shell",
              },
            ],
          },
        },
      ],
    },
  ],
});
