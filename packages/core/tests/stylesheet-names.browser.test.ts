import { expect, test } from "vite-plus/test";
import { server } from "vite-plus/test/browser";

const namesTheEngineLacks: readonly string[] =
  server.browser === "webkit" ? ["forced-color-adjust"] : [];

const vendorPrefix = /^-(?:webkit|moz)-/;

function namesNoPropertyHas(css: string): string[] {
  const rules = css.replaceAll(/@property [^{]+\{[^}]*\}/g, "");
  const declared = [...rules.matchAll(/[{;]\s*([a-zA-Z-]+)\s*:[^;{}]*(?=[;}])/g)].map(
    ([, name]) => name,
  );
  return [...new Set(declared)].filter(
    (name) => !name.startsWith("--") && !vendorPrefix.test(name) && !CSS.supports(name, "initial"),
  );
}

test("every property the built stylesheet sets has a name the engine knows, but for forced-color-adjust in WebKit", async () => {
  const response = await fetch(new URL("../dist/styles.css", import.meta.url), {
    headers: { accept: "text/css" },
  });
  const stylesheet = await response.text();

  expect(stylesheet).toContain("@layer");
  expect(namesNoPropertyHas(stylesheet)).toEqual(namesTheEngineLacks);
});

test("a misspelt property is named, beside a custom property, a prefixed one and a selector's pseudo-class", () => {
  expect(
    namesNoPropertyHas(
      "@media (min-width: 1px){.a:hover{colr:red}.b{--own:1;-webkit-box-orient:vertical;color:red}}",
    ),
  ).toEqual(["colr"]);
});
