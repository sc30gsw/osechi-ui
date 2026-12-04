import { skillChecks } from "#/scripts/skill-checks.ts";

const componentTests = [
  "packages/core/tests/box.test.tsx",
  "packages/core/tests/color-scheme.test.tsx",
  "packages/core/tests/colors.test.tsx",
  "packages/core/tests/component-contract.test.tsx",
  "packages/core/tests/headless.test.tsx",
  "packages/core/tests/layout.test.tsx",
  "packages/core/tests/solix-provider.test.tsx",
  "packages/core/tests/streaming.test.tsx",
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
              { file: "packages/core/tests/component-contract.test.tsx" },
              { file: "packages/core/tests/box.test.tsx" },
              { file: "packages/core/tests/colors.test.tsx" },
            ],
            othersPass: true,
          },
        },
      ],
    },
    {
      name: "a Grid column writes during the server render",
      why: "A member must not write the shared membership signal while a column joins; the diagnostics gate must catch the server write.",
      edits: [
        {
          file: "packages/core/src/query-container.ts",
          replace: "      membership.members.push(member);\n",
          with: "      membership.members.push(member);\n      membership.notify();\n",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/layout.test.tsx"] },
          expect: {
            fail: [
              { file: "packages/core/tests/layout.test.tsx", saying: "SERVER_WRITE" },
              {
                file: "packages/core/tests/layout.test.tsx",
                test: "a signal written in a server render at the end of this file",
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
                test: "a Grid with media queries streams its shell",
                saying: "SERVER_WRITE",
              },
            ],
          },
        },
      ],
    },
  ],
});
