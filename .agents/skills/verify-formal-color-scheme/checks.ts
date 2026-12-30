import { skillChecks } from "#/scripts/skill-checks.ts";

const scheme = "formal/color-scheme/ColorScheme.tla.ts";
const nested = "formal/color-scheme/NestedScheme.tla.ts";
const kernel = "packages/core/src/color-scheme-states.ts";
const rendered = "packages/core/tests/color-scheme-model.browser.test.tsx";

const modelRun = (model: typeof scheme | typeof nested, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: scheme },
    { tool: "tlc", model: nested },
    { tool: "vitest", files: [
        "tests/formal-typescript-models.test.ts",
        "tests/formal-kernels.test.ts",
        rendered,
      ],
    },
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
      steps: [modelRun(scheme, "aForcedSchemeRefusesTheControls")],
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
      steps: [modelRun(scheme, "aReadProviderWritesTheComputedScheme")],
    },
    {
      name: "the model writes before it has read its manager",
      why: "The model's rule that nothing is written before the read must fail when a flip of the system writes.",
      edits: [{ file: scheme, replace: "  if (read) written = shownWith(stored);", with: "  written = shownWith(stored);" }],
      steps: [modelRun(scheme, "nothingIsWrittenBeforeTheManagerIsRead")],
    },
    {
      name: "the model's provider may never read its manager",
      why: "The model's rule that the provider reads in the end must fail when nothing makes the read happen.",
      edits: [{ file: scheme, replace: "/** @fair */\nexport const readManager", with: "export const readManager" }],
      steps: [modelRun(scheme, "theProviderEventuallyReads")],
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
      steps: [modelRun(nested, "schemePropsWithoutARootThrow")],
    },
  ],
});
