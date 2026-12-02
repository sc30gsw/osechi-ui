import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "@solidjs/web";
import fc from "fast-check";
import { afterAll, expect, test } from "vite-plus/test";
import { PreviewOf } from "#/src/Configurator.tsx";
import { elementOf } from "#/src/element.ts";
import { codeOf, snippetTokens } from "#/src/print-element.ts";
import type { Component } from "solid-js";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import {
  elementsOf,
  normalised,
  runsPerComponent,
  snippetDirectory,
} from "#/tests/support/round-trip.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { compileErrorsOf } from "../../../scripts/configurator-scenes.ts";

const directory = join(import.meta.dirname, "..", snippetDirectory, "server");
let count = 0;
const written = new Map<string, string>();
/**
 * What a generated value may get wrong against its prop's type, since the values are drawn from
 * the controls and not from the type: a value, an object or a required prop the type refuses.
 */
const valueErrors = new Set([2322, 2326, 2345, 2353, 2559, 2739, 2741, 2769]);
const typeCheckTimeout = 120_000;

mkdirSync(directory, { recursive: true });

afterAll(() => rmSync(directory, { recursive: true, force: true }));

async function compiled(name: string, code: string): Promise<Component> {
  count += 1;
  const file = join(directory, `server-${name}-${count}.tsx`);
  writeFileSync(file, code);
  written.set(file, code);
  const module: { Demo?: Component } = await import(file);
  if (module.Demo === undefined) throw new Error(`${file} exports no Demo:\n${code}`);
  return module.Demo;
}

test("for generated values of every component, the printed code, compiled as a module of its own, renders on the server exactly the markup the configurator's preview renders, hydration keys aside", async (context) => {
  for (const name of configuredComponents) {
    const input = inputOf(name);
    await assertProperty(
      context,
      fc.asyncProperty(elementsOf(input), async (element) => {
        const code = codeOf(snippetTokens(input, element));
        const Demo = await compiled(name, code);
        const printed = normalised(renderToString(() => <Demo />));
        const previewed = normalised(
          renderToString(() => <PreviewOf input={input} element={element} />),
        );
        expect(printed, code).toBe(previewed);
      }),
      { numRuns: runsPerComponent },
    );
  }
}, 600_000);

function errorsOf(files: readonly string[], kept: (code: number) => boolean): string[] {
  return [...compileErrorsOf(files)].flatMap(([file, errors]) =>
    errors
      .filter(({ code }) => kept(code))
      .map(({ code, text }) => `TS${code} ${text}\n${written.get(file) ?? file}`),
  );
}

test(
  "every printed module the generated values gave type-checks but for a value its prop's type refuses: no attribute twice, no name it does not import, no module it cannot find",
  () => {
    expect(written.size).toBeGreaterThan(0);
    expect(errorsOf([...written.keys()], (code) => !valueErrors.has(code))).toEqual([]);
  },
  typeCheckTimeout,
);

test(
  "the code every component starts with type-checks with no error at all",
  async () => {
    const files: string[] = [];
    for (const name of configuredComponents) {
      const input = inputOf(name);
      const code = codeOf(snippetTokens(input, elementOf(input, input.initial)));
      await compiled(name, code);
      files.push(join(directory, `server-${name}-${count}.tsx`));
    }
    expect(errorsOf(files, () => true)).toEqual([]);
  },
  typeCheckTimeout,
);
