import { partPatterns, storyNames } from "#/scripts/component-parts.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const nodeFiles = [
  "apps/configurator/tests/imports.test.ts",
  "apps/configurator/tests/normalised.test.ts",
  "apps/configurator/tests/print-element.test.ts",
  "apps/configurator/tests/scenes.test.ts",
  "apps/configurator/tests/server-render.test.tsx",
  "apps/configurator/tests/values.test.ts",
];
const serverRoundTripFile = "apps/configurator/tests/round-trip.test.tsx";
const rendersTheSame = (component: string) =>
  `for generated values of ${component}, the printed code, compiled as a module of its own, renders on the server exactly the markup the configurator's preview renders`;
const browserFile = "apps/configurator/tests/configurator.browser.test.tsx";
const everyConfiguratorFile = "apps/configurator/tests/every-configurator.browser.test.tsx";
const oneOffFiles = [
  browserFile,
  "apps/configurator/tests/pending-edits.browser.test.tsx",
  "apps/configurator/tests/preview-room.browser.test.tsx",
];
const everyComponentFiles = [
  everyConfiguratorFile,
  "apps/configurator/tests/axe-dark.browser.test.tsx",
  "apps/configurator/tests/axe-light.browser.test.tsx",
  "apps/configurator/tests/round-trip.browser.test.tsx",
];
const mostComponentsInOneRun = 80;
const partsByComponent = partPatterns(storyNames, mostComponentsInOneRun, (names) => `.*\\b${names}\\b`);

function browserRunsIn(engine: string) {
  const run = { tool: "vitest", projects: [`configurator (${engine})`], seed: 1, timeoutMs: 600_000 } as const;
  return [
    { ...run, files: oneOffFiles },
    ...partsByComponent.map((testNamePattern) => ({ ...run, files: everyComponentFiles, testNamePattern })),
  ];
}

export default skillChecks({
  run: [
    { tool: "vitest", files: nodeFiles, seed: 1, timeoutMs: 600_000 },
    ...partsByComponent.map((testNamePattern) => ({ tool: "vitest", files: [serverRoundTripFile], testNamePattern, seed: 1, timeoutMs: 600_000 }) as const),
    ...["chromium", "firefox", "webkit"].flatMap(browserRunsIn),
  ],
  breaks: [
    {
      name: "text printing accepts collapsible JSX text",
      why: "The printer must escape or reject text whose whitespace JSX collapses, or the printed code renders different text.",
      edits: [{ file: "apps/configurator/src/print-element.ts", replace: 'const safeText = /^[^\\s{}<>&]+(?: [^\\s{}<>&]+)*$/;', with: 'const safeText = /^[^\\r\\n]*$/;' }],
      steps: [{ run: { tool: "vitest", files: ["apps/configurator/tests/print-element.test.ts"], seed: 1 }, expect: { fail: [{ file: "apps/configurator/tests/print-element.test.ts", test: "text that JSX would not keep as written, repeated spaces or a tab among them, is printed as a string in braces" }] } }],
    },
    {
      name: "object keys print in sorted order",
      why: "The printer must preserve the object declaration order so the printed snippet renders the same object the controls hold.",
      edits: [{ file: "apps/configurator/src/print-element.ts", replace: "Object.keys(value).map", with: "Object.keys(value).sort().map" }],
      steps: [{ run: { tool: "vitest", files: [serverRoundTripFile, "apps/configurator/tests/print-element.test.ts"], seed: 1 }, expect: { fail: [{ file: serverRoundTripFile, test: rendersTheSame("Button") }, { file: "apps/configurator/tests/print-element.test.ts", test: "an object's keys are printed in the object's own order" }] } }],
    },
    {
      name: "the printed element drops its last prop",
      why: "The snippet must print every prop whose value rendered the preview.",
      edits: [{ file: "apps/configurator/src/print-element.ts", replace: "sceneTokens(scene.before, attributesOf(element), scene.after", with: "sceneTokens(scene.before, attributesOf(element).slice(0, -1), scene.after" }],
      steps: [{ run: { tool: "vitest", files: [serverRoundTripFile], seed: 1 }, expect: { fail: [{ file: serverRoundTripFile, test: rendersTheSame("Grid") }] } }],
    },
    {
      name: "every slider is named size",
      why: "Each control must be named after the public prop it sets.",
      edits: [
        {
          file: "apps/configurator/src/controls.tsx",
          replace: "        <Label for={props.id} spec={props.spec} />\n        <Box component=\"span\" fz=\"sm\" c=\"text\" ff={monospace}>",
          with: "        <Label for={props.id} spec={{ ...props.spec, name: \"size\" }} />\n        <Box component=\"span\" fz=\"sm\" c=\"text\" ff={monospace}>",
        },
      ],
      steps: [{ run: { tool: "vitest", files: [everyConfiguratorFile] }, expect: { fail: [{ file: everyConfiguratorFile, test: "the configurator of Button starts unchanged", saying: "names that two controls share" }] } }],
    },
    {
      name: "the slider announces its position",
      why: "A slider must announce the value it sets, not only where its thumb sits.",
      edits: [{ file: "apps/configurator/src/controls.tsx", replace: "aria-valuetext={step()}", with: "aria-valuetext={String(position())}" }],
      steps: [{ run: { tool: "vitest", files: [browserFile] }, expect: { fail: [{ file: browserFile, test: "a scale's slider says the step it is on, not its position" }] } }],
    },
    {
      name: "swatch radios do not share a group",
      why: "Swatches of one control form one radio group so keyboard arrows move within the choice.",
      edits: [
        {
          file: "apps/configurator/src/controls.tsx",
          replace: "      type=\"radio\"\n      name={group}\n      value={choice}",
          with: "      type=\"radio\"\n      name={`${group}-${choice}`}\n      value={choice}",
        },
      ],
      steps: [{ run: { tool: "vitest", files: [browserFile] }, expect: { fail: [{ file: browserFile, test: "the colour's swatches are one radio group with the chosen one checked" }] } }],
    },
    {
      name: "a scene may write duplicate props",
      why: "The scene contract must refuse fixed props that the printed code can also write.",
      edits: [{ file: "scripts/configurator-scenes.ts", replace: "  if (spreads.length !== 1) {", with: "  if (spreads.length === 0) {" }],
      steps: [{ run: { tool: "vitest", files: ["apps/configurator/tests/scenes.test.ts"] }, expect: { fail: [{ file: "apps/configurator/tests/scenes.test.ts", test: "a scene is refused when it does not spread its props exactly once" }] } }],
    },
  ],
});
