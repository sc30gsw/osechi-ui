import { skillChecks } from "#/scripts/skill-checks.ts";

const seamTests = [
  "packages/core/tests/headless.test.tsx",
  "packages/core/tests/button-server.test.tsx",
  "packages/core/tests/bound-pair.browser.test.tsx",
  "packages/core/tests/style-string.test.tsx",
];

export default skillChecks({
  run: [
    { tool: "check" },
    { tool: "vitest", files: seamTests, seed: 2129404205 },
    { tool: "e2e", files: ["apps/playground/tests/behaviour-seam.e2e.ts"], seed: 2129404205 },
  ],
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
      why: "A placement or custom property that the SDK's slot returns must win over a consumer's style, as the owner decided.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "return withConsumerStyle(yielded, styled.style as Style | undefined, kept);",
          with: "return withConsumerStyle({ ...yielded, ...kept }, styled.style as Style | undefined);",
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
      name: "an attribute the component lists as its own takes the SDK's value",
      why: "A slot's ours must keep the SDK from writing an attribute the component decides, such as a Button's type or disabled.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "return merge(behaviour, oursAlone(ours, attributes), handlers, {",
          with: "return merge(behaviour, handlers, {",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/headless.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [{ file: "packages/core/tests/headless.test.tsx", saying: "Counterexample", test: "bindSlot takes the value of each attribute it is told is ours" }],
          },
        },
      ],
    },
    {
      name: "a behaviour binds its slots when its applies does not hold",
      why: "A behaviour whose applies does not hold must leave its parts with their styled attributes and none of the SDK's.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "const part = merge(() => (applies() ? behaved : unbehaved));",
          with: "const part = merge(() => behaved);",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/headless.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [{ file: "packages/core/tests/headless.test.tsx", saying: "Counterexample", test: "createBehaviour binds the SDK's slots only while applies holds" }],
          },
        },
      ],
    },
    {
      name: "Button binds the SDK's button to every root",
      why: "Only a native button root may be bound to the SDK's button, since the SDK gives any other root a role, a tab stop and key activation.",
      edits: [
        {
          file: "packages/core/src/button-behaviour.ts",
          replace: "    }),\n    () => isNativeButton(props),\n  );",
          with: "    }),\n    () => true,\n  );",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/button-parity.browser.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [{ file: "packages/core/tests/button-parity.browser.test.tsx", saying: "Counterexample", test: "for generated props, the root's attributes, focus and activation are what the reference gives for them" }],
          },
        },
      ],
    },
    {
      name: "an event already prevented skips the consumer's and the component's handlers",
      why: "A Button's onClick must run for a click whose default an ancestor prevented, and the SDK's handler must not.",
      edits: [
        {
          file: "packages/core/src/headless.ts",
          replace: "if (!hearsHandler(props === behaviour, event.defaultPrevented, stopped)) continue;",
          with: "if (stopped || event.defaultPrevented) continue;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: ["packages/core/tests/headless.test.tsx"], seed: 2129404205 },
          expect: {
            fail: [{ file: "packages/core/tests/headless.test.tsx", test: "bindSlot reaches the consumer's and the component's handlers with an event whose default is already prevented" }],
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
            "slots: Slots & {\n      [Part in keyof Slots]: Part extends typeof rootPart\n        ? Bound<P, RootBehaviourProps<Slots[Part]>>\n        : Part extends Name\n          ? BoundSlot<P>\n          : never;\n    },",
          with: "slots: { [Part in keyof Slots]: BoundSlot<P> },",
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
