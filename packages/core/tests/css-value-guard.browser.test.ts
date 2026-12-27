import { createComponent, render } from "@solidjs/web";
import * as fc from "fast-check";
import { afterEach, expect, test } from "vite-plus/test";
import type * as CssSyntax from "#/src/css-syntax.ts";
import type * as Library from "#/src/index.ts";
import { assertProperty } from "../../../tests/support/properties.ts";

const { OsechiProvider } = (await import("#/dist/index.js")) as typeof Library;
const { declarable, isWritable, mapWords } =
  (await import("#/dist/css-syntax.js")) as typeof CssSyntax;

const generatedRuns = 1500;
const names = ["", "1", "-.5e3", "a", "#", "-"];
const inside = ["[", "]", "(", ")", "a", " ", "'"];
const others = [
  "\u00e9",
  "@",
  "+",
  '"',
  ",",
  "\n",
  "\u0001",
  "/",
  "%",
  ";",
  "{",
  "}",
  "<",
  "!",
  "--",
];
const url = fc
  .tuple(
    fc.constantFrom(...names),
    fc.constantFrom("url(", "URL("),
    fc.array(fc.constantFrom(...inside), { maxLength: 3 }),
  )
  .map(([name, open, rest]) => `${name}${open}${rest.join("")})`);
const pieces = fc
  .array(
    fc.constantFrom(...names, ...inside, ...others, "url(", "/*", "*/", "<!--", "\\", "\\\n", "\0"),
    {
      maxLength: 7,
    },
  )
  .map((parts) => parts.join(""));

const hosts: HTMLElement[] = [];

afterEach(() => {
  for (const host of hosts.splice(0)) host.remove();
});

test("a theme value that isWritable accepts leaves the declaration and the rule after it as the provider wrote them", async (context) => {
  const host = document.createElement("div");
  document.body.append(host);
  hosts.push(host);
  const after = "7px";
  const last = "8px";
  let accepted = 0;
  await assertProperty(
    context,
    fc.property(fc.oneof(url, pieces), (value) => {
      if (!isWritable(value)) return;
      accepted += 1;
      const dispose = render(
        () =>
          createComponent(OsechiProvider, {
            getRootElement: () => host,
            cssVariablesResolver: () => ({
              variables: { "--probe-value": value, "--probe-after": after },
              light: { "--probe-last": last },
              dark: { "--probe-last": last },
            }),
            children: undefined,
          }),
        host,
      );
      const read = (name: string) => getComputedStyle(host).getPropertyValue(name).trim();
      const found = { after: read("--probe-after"), last: read("--probe-last") };
      dispose();
      expect(found, JSON.stringify(value)).toEqual({ after, last });
    }),
    { numRuns: generatedRuns },
  );
  expect(accepted).toBeGreaterThan(generatedRuns / 10);
});

test("a value that holds a semicolon or a brace and that declarable keeps, as given and with its words mapped, leaves the declaration after it in a style attribute", async (context) => {
  const after = "7px";
  const quoted = fc
    .tuple(pieces, fc.constantFrom('url("a;b")', "'{;}'", "url(a;b)"), pieces)
    .map((parts) => parts.join(""));
  let accepted = 0;
  await assertProperty(
    context,
    fc.property(quoted, (value) => {
      if (declarable(value) === undefined) return;
      accepted += 1;
      for (const written of [value, mapWords(value, (word) => word)]) {
        const element = document.createElement("div");
        element.setAttribute("style", `--probe-value:${written};--probe-after:${after}`);
        const names = [...element.style].filter((name) => name !== "--probe-value");
        expect(names, JSON.stringify(written)).toEqual(["--probe-after"]);
        expect(element.style.getPropertyValue("--probe-after")).toBe(after);
      }
    }),
    { numRuns: generatedRuns },
  );
  expect(accepted).toBeGreaterThan(generatedRuns / 10);
});
