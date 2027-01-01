import { contractFileOf, contractFiles } from "#/packages/core/tests/contract-share.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const fixedCaseTests = [
  "packages/core/tests/box.test.tsx",
  "packages/core/tests/carried-consumer-wins.test.tsx",
  "packages/core/tests/color-scheme.test.tsx",
  "packages/core/tests/colors.test.tsx",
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

const boxCaseFiles = ["packages/core/tests/box.test.tsx", "packages/core/tests/colors.test.tsx"];

export default skillChecks({
  run: [
    { tool: "vitest", files: contractFiles.slice(0, 3), seed: -413326733 },
    { tool: "vitest", files: contractFiles.slice(3), seed: -413326733 },
    { tool: "vitest", files: fixedCaseTests, seed: -413326733 },
  ],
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
          run: { tool: "vitest", files: [...boxCaseFiles, contractFileOf("Box")], seed: -413326733 },
          expect: {
            fail: [
              { file: contractFileOf("Box"), test: "Box starts its root with exactly the classes of its compiled root styles" },
              { file: "packages/core/tests/box.test.tsx", test: "Box: a responsive value sets its base and each breakpoint it names" },
              { file: "packages/core/tests/colors.test.tsx", test: "the colour style props resolve a palette, its shade and the primary the way color does" },
            ],
          },
        },
        {
          run: { tool: "vitest", files: fixedCaseTests.filter((file) => !boxCaseFiles.includes(file)), seed: -413326733 },
          expect: { pass: [{ file: "packages/core/tests/headless.test.tsx", test: "bindSlot reaches the consumer's and the component's handlers with an event whose default is already prevented" }] },
        },
      ],
    },
    {
      name: "unstyled drops a panel's motion",
      why: "An unstyled Collapse or Accordion.Panel must still open and close over its transitionDuration, so unstyled keeps the classes of its motion.",
      edits: [
        {
          file: "packages/core/src/parts.ts",
          replace: "options?.motion === undefined ? undefined",
          with: "options?.motion === undefined || props.unstyled ? undefined",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [contractFileOf("Collapse"), contractFileOf("AccordionPanel")], seed: -413326733 },
          expect: {
            fail: [
              {
                file: contractFileOf("Collapse"),
                test: "Collapse with unstyled drops every class of its compiled styles",
              },
              {
                file: contractFileOf("AccordionPanel"),
                test: "AccordionPanel with unstyled drops every class of its compiled styles",
              },
            ],
          },
        },
      ],
    },
    {
      name: "a part a library component draws lands on a box around it",
      why: "What styles, classes and attributes give the loader part of LoadingOverlay must reach the Loader itself, or a colour is painted beside it and an aria-label names nothing.",
      edits: [
        {
          file: "packages/core/src/LoadingOverlay.tsx",
          replace:
            '<Loader\n              role="presentation"\n              unstyled={props.unstyled}\n              {...part("loader", () => props.loaderProps)}\n            />',
          with: '<div {...part("loader")}>\n              <Loader role="presentation" unstyled={props.unstyled} {...props.loaderProps} />\n            </div>',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [contractFileOf("LoadingOverlay")], seed: -413326733 },
          expect: {
            fail: [
              {
                file: contractFileOf("LoadingOverlay"),
                test: "LoadingOverlay renders, under its fixture, the root on one element",
              },
            ],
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
            "function sourcesOf(styling: PartStyling, name: string): readonly Source[] {\n  return [...themeSourcesOf(styling, name), ...givenSourcesOf(styling, name)];\n}",
          with: "function sourcesOf(styling: PartStyling, name: string): readonly Source[] {\n  const themes = themeSourcesOf(styling, name);\n  const given = givenSourcesOf(styling, name);\n  return carriersOf(styling.carried(), name).length === 0\n    ? [...themes, ...given]\n    : [themes[0], given[0], ...themes.slice(1), ...given.slice(1)];\n}",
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
      name: "a wrap forwards its theme as the inner carrier's consumer props",
      why: "A wrap must forward its theme as a theme source, so a theme entry keyed by ModalContent or InputLabel still beats a theme entry keyed by Modal or TextInput.",
      edits: [
        {
          file: "packages/core/src/parts.ts",
          replace:
            "consumerClasses(styling, name),",
          with: "themeClasses(styling, name), consumerClasses(styling, name),",
        },
        {
          file: "packages/core/src/parts.ts",
          replace:
            "ofEachWrappedPart((name) => consumerStyle(styling, name)),",
          with: "ofEachWrappedPart((name) => partStyle(styling, name)),",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/carried-consumer-wins.test.tsx"] },
          expect: {
            fail: [
              {
                file: "packages/core/tests/carried-consumer-wins.test.tsx",
                test: "a theme entry for ModalContent beats a theme entry for Modal on the content",
              },
              {
                file: "packages/core/tests/carried-consumer-wins.test.tsx",
                test: "a theme entry for InputLabel beats a theme entry for TextInput on the label",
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
