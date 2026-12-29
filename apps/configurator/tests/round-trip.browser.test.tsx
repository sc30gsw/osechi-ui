import { render } from "@solidjs/web";
import * as fc from "fast-check";
import { flush } from "solid-js";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { commands, server } from "vite-plus/test/browser";
import { PreviewOf } from "#/src/Configurator.tsx";
import { codeOf, snippetTokens } from "#/src/print-element.ts";
import type { Component } from "solid-js";
import { configuredComponents, inputOf } from "#/tests/support/inputs.ts";
import {
  elementsOf,
  normalised,
  runsPerComponent,
  selectsThePage,
  snippetDirectory,
} from "#/tests/support/round-trip.ts";
import { assertProperty } from "../../../tests/support/properties.ts";
import { isReached } from "../../../tests/support/reached-components.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const onlyIn = "chromium";
const perComponentTimeout = 120_000;
const seedThatDrewThePage = 1346231885;
const packageDirectory = "apps/configurator";
const written: string[] = [];
let count = 0;

beforeAll(linkLibraryStylesheets);

afterAll(async () => {
  await Promise.all(written.splice(0).map((file) => commands.removeFile(file)));
});

async function compiled(name: string, code: string): Promise<Component> {
  count += 1;
  const file = `${snippetDirectory}/browser/${name}-${count}.tsx`;
  const fromTheRoot = `${packageDirectory}/${file}`;
  await commands.writeFile(fromTheRoot, code);
  written.push(fromTheRoot);
  const module: { Demo?: Component } = await import(`../${file}`);
  if (module.Demo === undefined) throw new Error(`${file} exports no Demo:\n${code}`);
  return module.Demo;
}

function rendered(view: () => unknown): string {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as () => never, host);
  flush();
  const html = host.innerHTML;
  dispose();
  host.remove();
  return normalised(html);
}

test("no generated target selects the page itself, which has no name to give a tooltip", async (context) => {
  await assertProperty(
    context,
    fc.property(elementsOf(inputOf("Tooltip")), ({ props }) => {
      expect(selectsThePage(Object.fromEntries(props).target)).toBe(false);
    }),
    { seed: seedThatDrewThePage, numRuns: runsPerComponent },
  );
});

const reachedComponents = configuredComponents.filter(isReached);

test("the printed code is given components to render", () => {
  expect(configuredComponents.length).toBeGreaterThan(0);
});

test.runIf(server.browser === onlyIn).for(reachedComponents)(
  "for generated values of %s, the printed code, compiled as a module of its own, renders in the browser exactly the markup the configurator's preview renders",
  { tags: ["rule:code-configurator-prints-renders"], timeout: perComponentTimeout },
  async (name, context) => {
    const input = inputOf(name);
    await assertProperty(
      context,
      fc.property(elementsOf(input), async (element) => {
        const code = codeOf(snippetTokens(input, element));
        const Demo = await compiled(name, code);
        const printed = rendered(() => <Demo />);
        const previewed = rendered(() => <PreviewOf input={input} element={element} />);
        expect(printed, code).toBe(previewed);
      }),
      { numRuns: runsPerComponent },
    );
  },
);
