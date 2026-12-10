import { skillChecks } from "#/scripts/skill-checks.ts";

const seamTests = ["packages/core/tests/headless.test.tsx", "apps/playground/tests/behaviour-seam.test.ts"];

export default skillChecks({
  run: [{ tool: "check" }, { tool: "vitest", files: seamTests, seed: 2129404205 }],
  breaks: [
    {
      name: "the SDK's props merge first",
      why: "bindSlot must merge the consumer's, the component's and the SDK's props in that order.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "const inOrder: AnyProps[] = [styled, component, behaviour];",
          with: "const inOrder: AnyProps[] = [behaviour, styled, component];",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/headless.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [{ file: "packages/core/tests/headless.test.tsx", saying: "Counterexample", test: "bindSlot gives the behaviour only attributes, the consumer's over the component's" }],
          },
        },
      ],
    },
    {
      name: "the SDK's placement loses to the consumer's style",
      why: "A placement or custom property that the SDK's slot returns must win over a consumer's style, as ADR 0014 decides.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "return withSdkPlacement(withConsumerStyle(theirs, styled.style as Style), theirs);",
          with: "return withConsumerStyle(theirs, styled.style as Style);",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/headless.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [
              { file: "packages/core/tests/headless.test.tsx", saying: "Counterexample", test: "bindSlot gives the behaviour only attributes, the consumer's over the component's" },
              { file: "packages/core/tests/headless.test.tsx", saying: "to be 'sdk'", test: "bindSlot keeps the behaviour's value of each placement property" },
            ],
          },
        },
      ],
    },
    {
      name: "every slot accepts its bound part",
      why: "The seam's type must refuse a slot whose props do not satisfy the SDK slot.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace:
            "slots: Slots & {\n      [Part in keyof Slots]: Part extends typeof rootPart\n        ? Bound<P, RootBehaviourProps<Slots[Part]>>\n        : Part extends Name\n          ? Bound<P>\n          : never;\n    },",
          with: "slots: { [Part in keyof Slots]: Bound<P> },",
        },
      ],
      steps: [
        {
          run: { tool: "check" },
          expect: { fail: [{ file: "packages/core/tests/headless.test.tsx", saying: "Expected: literal boolean: false, Actual: literal boolean: true" }] },
        },
      ],
    },
  ],
});
