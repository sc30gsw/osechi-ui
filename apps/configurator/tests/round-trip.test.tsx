import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { renderToString } from "@solidjs/web";
import fc from "fast-check";
import { afterAll, expect, test } from "vite-plus/test";
import { PreviewOf } from "#/src/Configurator.tsx";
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

const directory = join(import.meta.dirname, "..", snippetDirectory);
let count = 0;

mkdirSync(directory, { recursive: true });

afterAll(() => rmSync(directory, { recursive: true, force: true }));

async function compiled(name: string, code: string): Promise<Component> {
  count += 1;
  const file = join(directory, `server-${name}-${count}.tsx`);
  writeFileSync(file, code);
  const module: { Demo?: Component } = await import(/* @vite-ignore */ file);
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
