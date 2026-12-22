import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const scheme = formalModels.colorScheme;
const nested = formalModels.nestedScheme;
const kernel = "packages/core/src/color-scheme-states.ts";
const differential = "tests/formal-differential.test.ts";
const rendered = "packages/core/tests/color-scheme-model.browser.test.tsx";
const replay =
  "the colour scheme model takes, from each state it reaches, the scheme that the kernel in packages/core/src/color-scheme-states.ts holds and writes, and the nested model takes the decision that kernel gives";

export default skillChecks({
  run: [
    { tool: "tlc", model: scheme },
    { tool: "tlc", model: nested },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts", rendered] },
  ],
  breaks: [
    {
      name: "the provider drops what another write gives it after the first read",
      why: "The kernel's steps stay right when the provider stops passing a control's scheme on, so only the rendered replay sees it.",
      edits: [
        {
          file: "packages/core/src/color-scheme.ts",
          replace: "    push?.(value);\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [rendered] },
          expect: { fail: [{ file: rendered, test: "the rendered provider takes each step of the model" }] },
        },
      ],
    },
    {
      name: "a forced provider still accepts a control's change",
      why: "Under forceColorScheme the controls change, store and clear nothing.",
      edits: [
        {
          file: kernel,
          replace: "  return force === undefined;",
          with: "  return true;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "auto always writes light",
      why: "auto follows the system, so a dark system writes dark.",
      edits: [
        {
          file: kernel,
          replace: '  if (held === "auto") return prefersDark ? "dark" : "light";',
          with: '  if (held === "auto") return "light";',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the model lets a forced provider store a set",
      why: "The model's rule that a forced scheme refuses the controls must fail when a set still writes stored.",
      edits: [
        {
          file: scheme,
          replace: 'Accepted == force = "none"',
          with: "Accepted == TRUE",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: scheme },
          expect: { fail: [{ file: scheme, saying: "aReadProviderWritesTheComputedScheme" }] },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "a nested provider with scheme props and no root passes the outer scheme on",
      why: "A nested provider given scheme props without getRootElement throws.",
      edits: [
        {
          file: kernel,
          replace: '  if (givenScheme) return "throw";\n  return "pass";',
          with: '  if (givenScheme) return "pass";\n  return "pass";',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: replay }] },
        },
      ],
    },
    {
      name: "the nested model passes the outer scheme on when scheme props have no root",
      why: "The nested model's rule that scheme props without a root throw must fail when that case passes.",
      edits: [
        {
          file: nested,
          replace: '  ELSE IF givenScheme THEN "throw"',
          with: '  ELSE IF givenScheme THEN "pass"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: nested },
          expect: { fail: [{ file: nested, saying: "schemePropsWithoutARootThrow" }] },
        },
      ],
    },
  ],
});
