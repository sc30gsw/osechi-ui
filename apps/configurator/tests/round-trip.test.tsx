import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "@solidjs/web";
import * as fc from "fast-check";
import { afterAll, expect, test, type TestContext } from "vite-plus/test";
import { PreviewOf } from "#/src/Configurator.tsx";
import { elementOf } from "#/src/element.ts";
import { codeOf, snippetTokens } from "#/src/print-element.ts";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import {
  elementsOf,
  generatedIdPrefix,
  normalised,
  runsPerComponent,
  snippetDirectory,
} from "#/tests/support/round-trip.ts";
import { valuesOf } from "#/tests/support/values.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { isReached } from "../../../tests/support/reached-components.ts";
import { compileErrorsOf } from "../../../scripts/syntax.ts";
import type { JSX } from "@solidjs/web";
import type { Component } from "solid-js";
import type { ConfiguratorInput, Element, PropSpec, Values } from "#/src/spec.ts";

const playedComponents = configuredComponents.filter(isReached);
const isReadFromItsType = ({ entries, shape }: PropSpec) =>
  entries !== undefined || shape !== undefined;
const takesAnObject = (name: string) => inputOf(name).props.some(isReadFromItsType);
const takenOnlyBeside: Readonly<Record<string, Values>> = { breakpoints: { type: "container" } };
const directory = join(import.meta.dirname, "..", snippetDirectory, "server");
let count = 0;
const written = new Map<string, string>();
const componentsPerProgram = 20;
const typeCheckedTogether = Array.from(
  { length: Math.ceil(playedComponents.length / componentsPerProgram) },
  (_, at) => playedComponents.slice(at * componentsPerProgram, (at + 1) * componentsPerProgram),
);
const propValueErrorCodes = {
  excessObjectLiteralProperty: 2561,
  typeNotAssignable: 2322,
  typeNotAssignableWithSuggestion: 2820,
  propertyTypesIncompatible: 2326,
  argumentNotAssignable: 2345,
  unknownObjectLiteralProperty: 2353,
  noCommonProperties: 2559,
  unknownObjectLiteralPropertyWithSuggestion: 2561,
  missingProperties: 2739,
  missingMoreProperties: 2740,
  missingProperty: 2741,
  noMatchingOverload: 2769,
} as const;
const refusedByPropType = new Set<number>(Object.values(propValueErrorCodes));
const typeCheckTimeout = 120_000;
const perComponentTimeout = 120_000;

function serverMarkup(code: () => JSX.Element): string {
  return normalised(renderToString(code, { renderId: generatedIdPrefix }));
}

mkdirSync(directory, { recursive: true });

afterAll(() => rmSync(directory, { recursive: true, force: true }));

function writeSnippet(name: string, code: string): string {
  count += 1;
  const file = join(directory, `server-${name}-${count}.tsx`);
  writeFileSync(file, code);
  written.set(file, code);
  return file;
}

async function compiled(name: string, code: string): Promise<Component> {
  const file = writeSnippet(name, code);
  const module: { Demo?: Component } = await import(file);
  if (module.Demo === undefined) throw new Error(`${file} exports no Demo:\n${code}`);
  return module.Demo;
}

async function expectSameServerMarkup(
  name: string,
  input: ConfiguratorInput,
  element: Element,
): Promise<void> {
  const code = codeOf(snippetTokens(input, element));
  const Demo = await compiled(name, code);
  const printed = serverMarkup(() => <Demo />);
  const previewed = serverMarkup(() => <PreviewOf input={input} element={element} />);
  expect(printed, code).toBe(previewed);
}

test("a value equal to an id the server generates is told apart from it", async () => {
  const input = inputOf("Textarea");
  const elementNaming = (id: string) =>
    elementOf(input, {
      ...input.initial,
      rightSection: "a",
      rightSectionProps: { "aria-labelledby": id },
    });
  const preview = renderToString(() => (
    <PreviewOf input={input} element={elementNaming("no-such-id")} />
  ));
  const generatedId = /\bid="([^"]+)"/.exec(preview)?.[1];
  if (generatedId === undefined) throw new Error(`the preview has no id:\n${preview}`);
  await expectSameServerMarkup("Textarea", input, elementNaming(generatedId));
});

test.for(playedComponents)(
  "for generated values of %s, the printed code, compiled as a module of its own, renders on the server exactly the markup the configurator's preview renders, hydration keys aside",
  { tags: ["rule:code-configurator-prints-renders"], timeout: perComponentTimeout },
  async (name, context) => {
    const input = inputOf(name);
    await assertProperty(
      context,
      fc.property(elementsOf(input), async (element) => {
        await expectSameServerMarkup(name, input, element);
      }),
      { numRuns: runsPerComponent },
    );
  },
);

function errorsOf(files: readonly string[], kept: (code: number) => boolean): string[] {
  return [...compileErrorsOf(files)].flatMap(([file, errors]) =>
    errors
      .filter(({ code }) => kept(code))
      .map(({ code, text }) => `TS${code} ${text}\n${written.get(file) ?? file}`),
  );
}

async function printedModulesOf(name: string, context: TestContext): Promise<readonly string[]> {
  const files: string[] = [];
  const input = inputOf(name);
  await assertProperty(
    context,
    fc.property(elementsOf(input), (element) => {
      files.push(writeSnippet(name, codeOf(snippetTokens(input, element))));
    }),
    { numRuns: runsPerComponent },
  );
  return files;
}

test("the list of components is not empty", () => {
  expect(configuredComponents.length).toBeGreaterThan(0);
});

test.for(typeCheckedTogether.map((names) => ({ names, from: names[0], to: names.at(-1) })))(
  "every printed module the generated values gave type-checks but for a value its prop's type refuses: no attribute twice, no name it does not import, no module it cannot find, from $from to $to",
  { timeout: typeCheckTimeout },
  async ({ names }, context) => {
    const files: string[] = [];
    for (const name of names) files.push(...(await printedModulesOf(name, context)));
    expect(files.length).toBeGreaterThan(0);
    expect(errorsOf(files, (code) => !refusedByPropType.has(code))).toEqual([]);
  },
);

test(
  "a value generated for a prop that takes an element's props or an object of its own is one its type takes",
  async (context) => {
    const files: string[] = [];
    for (const name of playedComponents.filter(takesAnObject)) {
      const input = inputOf(name);
      const objects = input.props.filter(isReadFromItsType);
      const beside = Object.fromEntries(
        objects.flatMap(({ name: prop }) => Object.entries(takenOnlyBeside[prop] ?? {})),
      );
      await assertProperty(
        context,
        fc.property(valuesOf(objects), (values) => {
          const element = elementOf(input, { ...input.initial, ...beside, ...values });
          files.push(writeSnippet(name, codeOf(snippetTokens(input, element))));
        }),
        { numRuns: runsPerComponent },
      );
    }
    expect(configuredComponents.filter(takesAnObject).length).toBeGreaterThan(0);
    expect(errorsOf(files, () => true)).toEqual([]);
  },
  typeCheckTimeout,
);

test(
  "a style part name one letter from the real one is a value its prop's type refuses, as is a name nothing like a real one",
  () => {
    const files = ["rot", "Dd9"].map((name) =>
      writeSnippet(
        "style-name",
        `import { Space } from "@osechi/core";\n\nexport function Demo() {\n  return <Space styles={{ ${name}: {} }} />;\n}\n`,
      ),
    );
    expect(errorsOf(files, () => true).map((error) => error.split(" ")[0])).toEqual([
      "TS2353",
      "TS2353",
    ]);
    expect(errorsOf(files, (code) => !refusedByPropType.has(code))).toEqual([]);
  },
  typeCheckTimeout,
);

test(
  "a value one letter from one its prop takes is a value the prop's type refuses, though the compiler answers with the value it guesses was meant",
  () => {
    const file = writeSnippet(
      "near-value",
      `import { CheckboxIndicator } from "@osechi/core";\n\nexport function Demo() {\n  return <CheckboxIndicator iconColor="ble" />;\n}\n`,
    );
    expect(errorsOf([file], () => true).map((error) => error.split(" ")[0])).toEqual(["TS2820"]);
    expect(errorsOf([file], (code) => !refusedByPropType.has(code))).toEqual([]);
  },
  typeCheckTimeout,
);

test(
  "the code every component starts with type-checks with no error at all",
  () => {
    const files = playedComponents.map((name) => {
      const input = inputOf(name);
      return writeSnippet(name, codeOf(snippetTokens(input, elementOf(input, input.initial))));
    });
    expect(errorsOf(files, () => true)).toEqual([]);
  },
  typeCheckTimeout,
);
