import { globSync } from "node:fs";
import { join, relative } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  libraryComponentProps,
  libraryEntries,
  libraryStaticParts,
} from "#/scripts/component-props.ts";
import { composedPackages } from "#/scripts/libraries.ts";
import { parseAll, parseText } from "#/scripts/syntax.ts";
import {
  creatorsAwaitingAnExample,
  propsAwaitingAnExample,
} from "#/tests/rules/fixtures/playground-examples.ts";
import {
  creatorsExportedBy,
  creatorsWithoutExample,
  propsWithoutExample,
} from "#/tests/support/playground-examples.ts";
import { repositoryRoot } from "#/tests/support/workspace.ts";

const playground = join(repositoryRoot, "apps/playground/src");
const fixtures = "tests/rules/fixtures/playground-examples.ts";
const entries = [...libraryEntries, ...composedPackages.map(({ entry }) => entry)];
const pageFiles = globSync("**/*.{ts,tsx}", { cwd: playground });
const page = new Map(
  parseAll(pageFiles.map((file) => join(playground, file))).map(
    (source) => [relative(playground, source.fileName), source] as const,
  ),
);

const pageOf = (files: Readonly<Record<string, string>>) =>
  new Map(
    Object.entries(files).map(([file, text]) => [
      file,
      parseText(text, file.endsWith("x") ? ".tsx" : ".ts"),
    ]),
  );

test(
  "a tag of the playground names every prop of its own that a component of the library has, there or on another component that takes the prop from the same type, or spreads an object while a file it reads sets a key of that name, but for the props in the list of the ones that wait, by the type that declares them, which holds no prop that is given",
  { tags: ["rule:playground-gives-every-prop"] },
  () => {
    const own = Object.fromEntries(
      Object.entries(libraryComponentProps(entries)).map(([component, props]) => [
        component,
        props.filter(({ name, shared }) => !shared && name !== "children"),
      ]),
    );

    expect(
      propsWithoutExample(own, libraryStaticParts(entries), page),
      `Give a new prop an example in the component's section of apps/playground/src/sections. Take a prop that now has one out of ${fixtures}, and never add one there.`,
    ).toEqual(propsAwaitingAnExample);
  },
);

test(
  "a file of the playground other than the one that only prints values calls every create function a package exports from its main entry, but for the functions in the list of the ones that wait, which holds no function that is called",
  { tags: ["rule:playground-calls-every-creator"] },
  () => {
    const mainEntries = globSync("packages/*/src/index.ts", { cwd: repositoryRoot });

    expect(
      creatorsWithoutExample(
        creatorsExportedBy(parseAll(mainEntries.map((entry) => join(repositoryRoot, entry)))),
        page,
      ),
      `Call a new function in a section of apps/playground/src/sections with a control that changes what it gives. PrimitivesSection.tsx prints a value only, so a call there does not count. Take a function that now has one out of ${fixtures}, and never add one there.`,
    ).toEqual(creatorsAwaitingAnExample);
  },
);

const from = (declaredBy: string, ...names: readonly string[]) =>
  names.map((name) => ({ name, declaredBy }));

test("a prop has an example when its component's tag names it, or the tag of another component that takes it from the same type does, spreads an object while a file it reads sets it, or the props that its owner's family takes for that part set it, and not when the tag spreads nothing or another section's file or the props of that name on another family do", () => {
  const files = {
    "sections/EnvelopeSection.tsx":
      'import { setups } from "#/src/sections/envelope-setups.ts";\nexport const EnvelopeSection = () => <><Envelope padding="md" {...setups.edge} /><Envelope.Flap inheritPadding /></>;',
    "sections/envelope-setups.ts": "export const setups = { edge: { withBorder: true } };",
    "sections/LanternSection.tsx":
      'import { setups } from "#/src/sections/lantern-setups.ts";\nexport const LanternSection = () => <><Lantern circle shadow={setups.shadow} /><Note.Field captionProps={{ size: "xl" }} /><Lantern captionProps={{ lines: 2 }} /></>;',
    "sections/lantern-setups.ts": "export const setups = { shadow: 1, orientation: 2 };",
  };

  expect(
    propsWithoutExample(
      {
        Lantern: from("LanternProps", "circle", "orientation"),
        Envelope: from("EnvelopeProps", "orientation", "padding", "shadow", "withBorder"),
        EnvelopeFlap: from("EnvelopeFlapProps", "inheritPadding", "bleed"),
        NoteCaption: from("NoteCaptionProps", "lines", "required", "size"),
        NoteField: from("NoteFieldProps", "captionProps"),
        Parcel: [...from("EnvelopeProps", "padding", "shadow"), ...from("ParcelProps", "size")],
      },
      { Envelope: ["Flap"], Note: ["Caption", "Field"] },
      pageOf(files),
    ),
  ).toEqual({
    LanternProps: ["orientation"],
    EnvelopeProps: ["orientation", "shadow"],
    EnvelopeFlapProps: ["bleed"],
    NoteCaptionProps: ["lines", "required"],
    ParcelProps: ["size"],
  });
});

test("a create function has an example when a section calls it, and not when only the section that prints raw values does", () => {
  const index = pageOf({
    "index.ts":
      'export { createCounter, type CounterOptions } from "#/src/a.ts";\nexport { createQueue } from "#/src/b.ts";\nexport { clamp } from "#/src/c.ts";',
  });

  expect(creatorsExportedBy([...index.values()])).toEqual(["createCounter", "createQueue"]);
  expect(
    creatorsWithoutExample(
      ["createCounter", "createQueue"],
      pageOf({
        "sections/CounterSection.tsx": "export const CounterSection = () => createCounter(0);",
        "sections/PrimitivesSection.tsx": "export const PrimitivesSection = () => createQueue();",
      }),
    ),
  ).toEqual(["createQueue"]);
});
