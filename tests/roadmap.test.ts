import { join } from "node:path";
import { expect, inject, test } from "vite-plus/test";
import { componentExports, library } from "#/packages/core/tests/built-library.ts";
import { primitivesLibrary } from "#/packages/primitives/tests/built-library.ts";
import { exportsReturningAJsxElement, openLibraryProgram } from "#/scripts/component-props.ts";
import { composedPackages, logicPackages, type NamedLibrary } from "#/scripts/libraries.ts";
import {
  type Built,
  carriersIn,
  type ConditionState,
  conditionProblems,
  conditionStateIn,
  hookPackages,
  parseRoadmap,
  readRoadmap,
  roadmapFile,
  roadmapProblems,
} from "#/scripts/roadmap.ts";

const builtTogether = async (packages: readonly NamedLibrary[]): Promise<Record<string, unknown>> =>
  Object.assign(
    {},
    ...(await Promise.all(
      packages.map(({ directory }) => import(join(directory, "dist/index.js"))),
    )),
  );

const composedLibrary = await builtTogether(composedPackages);
const logicLibrary = await builtTogether(logicPackages);

const builtByName: Record<string, unknown> = { ...library, ...composedLibrary };

function composedComponents(): string[] {
  const entries = composedPackages.map(({ entry }) => entry);
  const { program, elementFile } = openLibraryProgram(entries);
  try {
    return exportsReturningAJsxElement(program, elementFile, entries).map(({ text }) => text);
  } finally {
    program.dispose();
  }
}

const fixture = [
  "## v1.0",
  "",
  "1. **Gadgets** (merged): Gadget and Gizmo.",
  "2. **Widgets** (in progress): Widget, Sprocket.",
  "3. **Docs** (not started).",
  "",
  "### Leaving",
  "",
  "- **Doohickey** will leave once Widget is in the built library.",
  "",
  "### Packages",
  "",
  "- `@osechi/thing`.",
  "",
].join("\n");

function withLine(text: string, from: string, to: string): string {
  expect(text).toContain(from);
  return text.replace(from, to);
}

function stubLibrary(): Record<string, unknown> {
  function Gadget(): void {}
  function GadgetCol(): void {}
  function Widget(): void {}
  Object.assign(Gadget, { Col: GadgetCol });
  return { Gadget, GadgetCol, Widget };
}

test(`${roadmapFile} places every component of the built library once, in a step, as leaving or with the component that carries it, and every component and hook of a step marked merged is built by a registered library`, () => {
  const roadmap = readRoadmap();
  const composed = composedComponents();
  expect(Object.keys(composedLibrary)).toEqual(expect.arrayContaining(composed));
  const components = [...componentExports(), ...composed];
  const built: Built = {
    components,
    carriedBy: carriersIn(builtByName, components),
    hooks: [builtByName, logicLibrary, primitivesLibrary].flatMap(Object.keys),
  };

  expect(roadmap.steps.length).toBeGreaterThan(0);
  expect(roadmap.steps.some(({ hooks }) => hooks.length > 0)).toBe(true);
  expect(built.components).toContain("DirectionProvider");
  expect(built.components).toContain("ModalsProvider");
  expect(built.hooks).toContain("createDirection");
  expect(built.hooks).toContain("createModals");
  expect(built.hooks).toContain("createFormField");
  expect(roadmapProblems(roadmap, built)).toEqual([]);
});

test("the roadmap reads steps, statuses and leaving components", () => {
  expect(parseRoadmap(fixture)).toEqual({
    steps: [
      { name: "Gadgets", status: "merged", components: ["Gadget", "Gizmo"], hooks: [] },
      { name: "Widgets", status: "in progress", components: ["Widget", "Sprocket"], hooks: [] },
      { name: "Docs", status: "not started", components: [], hooks: [] },
    ],
    leaving: [{ component: "Doohickey", replacedBy: ["Widget"] }],
  });
});

test("a component carried as a static member of another, by identity, goes with that one's step", () => {
  const stub = stubLibrary();
  const names = Object.keys(stub);
  const built: Built = { components: names, carriedBy: carriersIn(stub, names), hooks: [] };
  const roadmap = parseRoadmap("## v1.0\n\n1. **Gadgets** (merged): Gadget, Widget.\n");

  expect(built.carriedBy).toEqual({ GadgetCol: "Gadget" });
  expect(roadmapProblems(roadmap, built)).toEqual([]);
  expect(
    roadmapProblems(
      parseRoadmap("## v1.0\n\n1. **Gadgets** (merged): Gadget, GadgetCol, Widget.\n"),
      built,
    ),
  ).toEqual([
    `${roadmapFile}: the built library carries GadgetCol as a static member of Gadget, so it goes with Gadget. Remove it from the roadmap.`,
  ]);
  expect(
    roadmapProblems(parseRoadmap("## v1.0\n\n1. **Gadgets** (merged): Widget.\n"), built),
  ).toEqual([
    `${roadmapFile}: the built library exports Gadget, which no step lists. Add it to the step it belongs to, or list it as leaving.`,
  ]);
});

test("a merged step missing a component, a component in no step, and a leaving component whose replacements are built each fail", () => {
  const problems = roadmapProblems(parseRoadmap(fixture), {
    components: ["Doohickey", "Gadget", "Thingamajig", "Widget"],
    carriedBy: {},
    hooks: [],
  });

  expect(problems).toEqual([
    `${roadmapFile}: Gadgets is marked merged, but the built library does not export Gizmo. Mark it in progress, or land them.`,
    `${roadmapFile}: the built library exports Thingamajig, which no step lists. Add it to the step it belongs to, or list it as leaving.`,
    `${roadmapFile}: Widget is in the built library, so Doohickey leaves now. Remove it from the library and from Leaving.`,
  ]);
});

test("a step marked not started that lists a built component fails", () => {
  const roadmap = parseRoadmap("## v1.0\n\n1. **Docs** (not started): Doc, Page.\n");

  expect(roadmapProblems(roadmap, { components: ["Doc"], carriedBy: {}, hooks: [] })).toEqual([
    `${roadmapFile}: Docs is marked not started, but the built library exports Doc. Mark it in progress.`,
  ]);
});

test("a leaving component that is gone, or whose replacement no step plans, fails", () => {
  const roadmap = parseRoadmap(
    withLine(
      fixture,
      "- **Doohickey** will leave once Widget is in the built library.",
      "- **Doohickey** will leave once Whatsit is in the built library.",
    ),
  );

  expect(
    roadmapProblems(roadmap, { components: ["Gadget", "Gizmo"], carriedBy: {}, hooks: [] }),
  ).toEqual([
    `${roadmapFile}: Doohickey is listed as leaving, but the built library no longer exports it. Remove it from Leaving.`,
    `${roadmapFile}: Doohickey is replaced by Whatsit, which no step lists. Add them to a step.`,
  ]);
});

test(
  "the roadmap refuses every step, leaving or duplicate line it cannot read, by line number, instead of passing over it",
  { tags: ["rule:roadmap-md-places-component"] },
  () => {
    const refusals: [string, string, string][] = [
      ["**Docs** (not started)", "**Docs** (Merged)", ':5: Docs has the status "Merged".'],
      ["**Docs** (not started)", "**Docs** (merged)", ":5: Docs adds no component"],
      ["Widget, Sprocket.", "Widget, sprocket.", ':4: "sprocket" is not a component name.'],
      ["3. **Docs**", "4. **Docs**", ":5: number the steps in order; this one is 3."],
      ["3. **Docs** (not started).", "- **Docs** (merged): Whatsit.", ":5: write a step"],
      ["- `@osechi/thing`.", "1. **Extras** (merged): Whatsit.", ":13: write a step"],
      ["- `@osechi/thing`.", "- **Extras** (merged): Whatsit.", ":13: write a step"],
      [
        "**Doohickey** will",
        "**Doohickey and Gadget** will",
        ":9: a leaving entry names exactly one",
      ],
      ["**Doohickey** will leave", "**Doohickey** leaves", ":9: write a leaving component"],
      ["Widget, Sprocket.", "Widget, Widget.", ":4 and ROADMAP.md:4: Widget is placed twice."],
      ["Widget, Sprocket.", "Gadget, Sprocket.", ":3 and ROADMAP.md:4: Gadget is placed twice."],
      ["**Doohickey** will", "**Sprocket** will", ":4 and ROADMAP.md:9: Sprocket is placed twice."],
    ];

    for (const [from, to, refusal] of refusals) {
      expect(() => parseRoadmap(withLine(fixture, from, to)), to).toThrow(
        `${roadmapFile}${refusal}`,
      );
    }
    expect(() =>
      parseRoadmap(
        withLine(
          fixture,
          "- **Doohickey** will leave once Widget is in the built library.",
          "- **Doohickey** will leave once Widget is in the built library.\n- **Doohickey** will leave once Gizmo is in the built library.",
        ),
      ),
    ).toThrow(`${roadmapFile}:9 and ${roadmapFile}:10: Doohickey is placed twice.`);
  },
);

const withCondition = [
  "## v1.0",
  "",
  "1. **Gadgets** (merged): Gadget.",
  "2. **Tooling** (merged).",
  "   - Merged when: `tests/tooling.test.ts` exists and `vp run verify` lists it.",
  "3. **Docs** (not started).",
  "   - Merged when: `tests/docs.test.ts` exists and `vp run verify` lists it.",
  "",
].join("\n");

function statesOf(states: Readonly<Record<string, ConditionState>>) {
  return (file: string): ConditionState => states[file] ?? "missing";
}

test(`every step of ${roadmapFile} that adds no component and is merged names its test, and every condition says the truth about the files the test runner lists for vp run verify`, () => {
  const { steps } = readRoadmap();

  expect(steps.filter(({ mergedWhen }) => mergedWhen !== undefined).length).toBeGreaterThan(0);
  expect(conditionProblems(steps, conditionStateIn(inject("testFilesOfEachProject")))).toEqual([]);
});

test("a condition's test is missing when no file has its path, not listed when no project of the run lists it, and listed otherwise", () => {
  const stateOf = conditionStateIn({ node: ["tests/roadmap.test.ts"], other: [] });

  expect(stateOf("tests/roadmap.test.ts")).toBe("listed");
  expect(stateOf(roadmapFile)).toBe("not listed");
  expect(stateOf("tests/no-such.test.ts")).toBe("missing");
});

test("a step that adds no component reads the condition on the line under it", () => {
  expect(parseRoadmap(withCondition).steps).toEqual([
    { name: "Gadgets", status: "merged", components: ["Gadget"], hooks: [] },
    {
      name: "Tooling",
      status: "merged",
      components: [],
      hooks: [],
      mergedWhen: "tests/tooling.test.ts",
    },
    {
      name: "Docs",
      status: "not started",
      components: [],
      hooks: [],
      mergedWhen: "tests/docs.test.ts",
    },
  ]);
});

test("a step says merged exactly when its condition's test exists and the runner lists it for verify", () => {
  const { steps } = parseRoadmap(withCondition);

  expect(conditionProblems(steps, statesOf({ "tests/tooling.test.ts": "listed" }))).toEqual([]);
  expect(conditionProblems(steps, statesOf({}))).toEqual([
    `${roadmapFile}: Tooling is marked merged, but tests/tooling.test.ts does not exist. Mark it in progress, or land it.`,
  ]);
  expect(conditionProblems(steps, statesOf({ "tests/tooling.test.ts": "not listed" }))).toEqual([
    `${roadmapFile}: Tooling is marked merged, but tests/tooling.test.ts is not a file \`vp run verify\` lists. Mark it in progress, or land it.`,
  ]);
  expect(
    conditionProblems(
      steps,
      statesOf({ "tests/tooling.test.ts": "listed", "tests/docs.test.ts": "listed" }),
    ),
  ).toEqual([
    `${roadmapFile}: Docs is marked not started, but tests/docs.test.ts exists and \`vp run verify\` lists it. Mark it merged.`,
  ]);
});

test("the roadmap refuses every condition it cannot read, or that has no step right above it or decides a step with components, by line number", () => {
  const refusals: [string, string, string][] = [
    [
      "   - Merged when: `tests/tooling.test.ts` exists and `vp run verify` lists it.",
      "   - Merged when: tests/tooling.test.ts exists.",
      ":5: write the condition as",
    ],
    [
      "   - Merged when: `tests/tooling.test.ts` exists and `vp run verify` lists it.",
      "- Merged when: `tests/tooling.test.ts` exists and `vp run verify` lists it.",
      ":5: write the condition as",
    ],
    [
      "2. **Tooling** (merged).\n",
      "2. **Tooling** (merged).\n\n",
      ":6: a condition goes on the line right under its step.",
    ],
    [
      "1. **Gadgets** (merged): Gadget.",
      "1. **Gadgets** (merged): Gadget.\n   - Merged when: `tests/gadget.test.ts` exists and `vp run verify` lists it.",
      ":4: Gadgets adds components",
    ],
    [
      "   - Merged when: `tests/tooling.test.ts` exists and `vp run verify` lists it.\n",
      "",
      ":4: Tooling adds no component or hook, so give it the condition",
    ],
  ];

  for (const [from, to, refusal] of refusals) {
    expect(() => parseRoadmap(withLine(withCondition, from, to)), to).toThrow(
      `${roadmapFile}${refusal}`,
    );
  }
});

const withHooks = [
  "## v1.0",
  "",
  "1. **Gadgets** (merged): Gadget.",
  "   - Hooks: `createGadget`.",
  "2. **Widgets** (in progress): Widget.",
  "   - Hooks: `createWidget` and `createSprocket`.",
  "3. **Hooks** (not started).",
  "   - Hooks: `createClipboard`, `createMove` and `createTimeout`.",
  "",
].join("\n");

test("a step reads its hooks from the line under it", () => {
  expect(parseRoadmap(withHooks).steps).toEqual([
    { name: "Gadgets", status: "merged", components: ["Gadget"], hooks: ["createGadget"] },
    {
      name: "Widgets",
      status: "in progress",
      components: ["Widget"],
      hooks: ["createWidget", "createSprocket"],
    },
    {
      name: "Hooks",
      status: "not started",
      components: [],
      hooks: ["createClipboard", "createMove", "createTimeout"],
    },
  ]);
});

test("a step not started that lists an exported hook, and a merged step whose hook is not exported, each fail", () => {
  const roadmap = parseRoadmap(withHooks);
  const components = ["Gadget", "Widget"];

  expect(
    roadmapProblems(roadmap, {
      components,
      carriedBy: {},
      hooks: ["createGadget", "createWidget"],
    }),
  ).toEqual([]);
  expect(
    roadmapProblems(roadmap, {
      components,
      carriedBy: {},
      hooks: ["createClipboard", "createWidget"],
    }),
  ).toEqual([
    `${roadmapFile}: Gadgets is marked merged, but none of ${hookPackages} exports createGadget. Mark it in progress, or land them.`,
    `${roadmapFile}: Hooks is marked not started, but one of ${hookPackages} exports createClipboard. Mark it in progress.`,
  ]);
});

test("the roadmap refuses every hooks line it cannot read, that has no step right above it, or that places a hook twice, and a condition on a step with hooks, by line number", () => {
  const refusals: [string, string, string][] = [
    [
      "   - Hooks: `createGadget`.",
      "   - Hooks: createGadget.",
      ':4: "createGadget" is not a hook',
    ],
    ["   - Hooks: `createGadget`.", "   - Hooks: `useGadget`.", ':4: "`useGadget`" is not a hook'],
    ["   - Hooks: `createGadget`.", "   - Hooks: `creategadget`.", ':4: "`creategadget`" is not'],
    ["   - Hooks: `createGadget`.", "- Hooks: `createGadget`.", ":4: write the hooks as"],
    [
      "   - Hooks: `createGadget`.",
      "    - Hooks: `createGadget`.",
      ':4: write the hooks as "   - Hooks: `createName` and `createName`.", indented 3 spaces under its step.',
    ],
    [
      "   - Hooks: `createGadget`.",
      "   - Hook: `createGadget`.",
      ":4: under a step, write only its Hooks line or its condition.",
    ],
    [
      "1. **Gadgets** (merged): Gadget.\n",
      "1. **Gadgets** (merged): Gadget.\n\n",
      ":5: a Hooks line goes on the line right under its step.",
    ],
    [
      "`createWidget` and `createSprocket`",
      "`createWidget` and `createGadget`",
      ":4 and ROADMAP.md:6: createGadget is placed twice.",
    ],
    [
      "3. **Hooks** (not started).",
      "3. **Hooks** (not started).\n   - Merged when: `tests/hooks.test.ts` exists and `vp run verify` lists it.",
      ":8: Hooks adds hooks, and the build checks them. Remove the condition.",
    ],
    [
      "   - Hooks: `createClipboard`, `createMove` and `createTimeout`.",
      "   - Hooks: `createClipboard`, `createMove` and `createTimeout`.\n   - Merged when: `tests/hooks.test.ts` exists and `vp run verify` lists it.",
      ":9: Hooks adds hooks, and the build checks them. Remove the condition.",
    ],
  ];

  for (const [from, to, refusal] of refusals) {
    expect(() => parseRoadmap(withLine(withHooks, from, to)), to).toThrow(
      `${roadmapFile}${refusal}`,
    );
  }
});

const tenSteps = [
  "## v1.0",
  "",
  ...Array.from(
    { length: 10 },
    (_, index) => `${index + 1}. **Step ${index + 1}** (not started): Part${index + 1}.`,
  ),
  "",
].join("\n");

test("a line under a step is indented to the step's text: 3 spaces under steps 1 to 9, and 4 under step 10 and up", () => {
  const underTenth = (line: string) => withLine(tenSteps, "Part10.", `Part10.\n${line}`);

  expect(parseRoadmap(underTenth("    - Hooks: `createTenth`.")).steps.at(-1)).toEqual({
    name: "Step 10",
    status: "not started",
    components: ["Part10"],
    hooks: ["createTenth"],
  });
  expect(() => parseRoadmap(underTenth("   - Hooks: `createTenth`."))).toThrow(
    `${roadmapFile}:13: write the hooks as "    - Hooks: \`createName\` and \`createName\`.", indented 4 spaces under its step.`,
  );
  expect(() =>
    parseRoadmap(
      withLine(
        withLine(tenSteps, "(not started): Part10.", "(merged)."),
        "(merged).",
        "(merged).\n   - Merged when: `tests/tenth.test.ts` exists and `vp run verify` lists it.",
      ),
    ),
  ).toThrow(
    `${roadmapFile}:13: write the condition as "    - Merged when: \`<test file>\` exists and \`vp run verify\` lists it.", indented 4 spaces under its step.`,
  );
  expect(() => parseRoadmap(withLine(tenSteps, "(not started): Part10.", "(merged)."))).toThrow(
    `${roadmapFile}:12: Step 10 adds no component or hook, so give it the condition that shows it merged, on the line under it: "    - Merged when:`,
  );
  expect(() =>
    parseRoadmap(
      withLine(
        withLine(tenSteps, "10. **Step 10**", "9. **Step 10**"),
        "Part10.",
        "Part10.\n   - Hooks: `createTenth`.",
      ),
    ),
  ).toThrow(`${roadmapFile}:12: number the steps in order; this one is 10.`);
});
