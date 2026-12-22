import { skillChecks } from "#/scripts/skill-checks.ts";

const visualFiles = [
  "packages/core/tests/visual-spec.browser.test.ts",
  "packages/core/tests/spec-runner.browser.test.ts",
  "packages/core/tests/spec-registry.test.ts",
];
const visualOnly = ["packages/core/tests/visual-spec.browser.test.ts"];
export default skillChecks({
  run: [{ tool: "vitest", files: visualFiles }],
  breaks: [
    {
      name: "Button's focus outline moves",
      why: "The visual spec must catch a change to the focus ring offset in every variant.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: 'outlineOffset: focusRing.outside,', with: 'outlineOffset: "0.25rem",' }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], test: "Button variant=filled, focus-visible" }] } }],
    },
    {
      name: "Button's default background matches the visual reference",
      why: "A look that newly matches its pending spec must fail as now holding so the ledger is moved.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      default: "var(--button-bg, var(--osechic-variant-background))",\n', with: '      default: "var(--button-bg, var(--osechic-variant-background))",\n      \'[data-variant="default"]\': "oklch(94% 0.001 286.375)",\n' }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], saying: "now holds: mark it holds", test: "Button variant=default, rest, light: background-color is oklch(94% 0.001 286.375)" }] } }],
    },
    {
      name: "Button's radius prop is disconnected",
      why: "The radius scale must reach the component's radius variable.",
      edits: [{ file: "packages/core/src/Button.tsx", replace: '      "button-radius": "radius",\n', with: "" }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], saying: "border-top-left-radius: expected 0.5rem", test: "Button radius=lg, rest, light: border-top-left-radius is 0.5rem" }] } }],
    },
    {
      name: "Button's size prop is disconnected",
      why: "The size scale must reach the component's height, padding and font-size variables.",
      edits: [
        {
          file: "packages/core/src/Button.tsx",
          replace: '      "button-height": () => (isCompactSize(props.size) ? undefined : props.size),\n',
          with: '      "button-height": () => undefined,\n',
        },
      ],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], test: "Button size=lg, rest, light, 414px wide: height is 3rem" }] } }],
    },
    {
      name: "a waiting cell is removed early",
      why: "A waiting entry that starts holding must fail until its parity-gap pin is removed with intent.",
      edits: [{ file: "packages/core/spec/look/Button.ts", replace: '  [{ variant: "default", state: "rest", property: "background-color" }, "Button 22"],\n', with: "" }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], saying: "background-color: expected", test: "Button variant=default, rest, light: background-color is" }] } }],
    },
    {
      name: "colour comparison rejects every equal colour",
      why: "The comparison must catch even a one-channel difference above tolerance, not reject equal colours.",
      edits: [{ file: "packages/core/spec/computed.ts", replace: "const channelTolerance = 2;", with: "const channelTolerance = -1;" }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], test: "Button variant=filled, rest, light: background-color is oklch(0.6204 0.195 253.83)" }] } }],
    },
    {
      name: "colour comparison accepts every colour",
      why: "The tolerance must be tight enough that a pending colour still differs from the reference.",
      edits: [{ file: "packages/core/spec/computed.ts", replace: "const channelTolerance = 2;", with: "const channelTolerance = 255;" }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], saying: "now holds: mark it holds", test: "Button variant=default, rest, light: background-color is oklch(94% 0.001 286.375)" }] } }],
    },
    {
      name: "the reference accent is indirection",
      why: "A visual reference value must be literal so a wrong spec fails before any fixture mounts.",
      edits: [{ file: "packages/core/spec/look/reference.ts", replace: 'const accent = "oklch(0.6204 0.195 253.83)";', with: 'const accent = "var(--osechi-color-blue-6)";' }],
      steps: [{ run: { tool: "vitest", files: visualOnly }, expect: { fail: [{ file: visualOnly[0], saying: "custom property", test: "Button variant=filled, rest, light: background-color is var(--osechi-color-blue-6)" }] } }],
    },
  ],
});
