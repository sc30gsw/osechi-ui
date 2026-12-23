import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const model = formalModels.direction;
const kernel = "packages/core/src/direction-states.ts";
const component = "packages/core/src/direction.tsx";
const differential = "tests/formal-direction-differential.test.ts";
const page = "packages/core/tests/direction-model.browser.test.tsx";
const replay =
  "the direction model takes, from each state it reaches, the steps that the kernel in packages/core/src/direction-states.ts gives for a mount, a write of the page, a look at it, a control and a switch of detectDirection";
const pageReplay = (dir: string, detects: boolean) =>
  `every step the direction model takes from dir ${dir} on <html>, initialDirection ltr and detectDirection ${detects} gives the direction and the dir the model says`;

const kernelRun = {
  run: { tool: "vitest", files: [differential] },
  expect: { fail: [{ file: differential, test: replay }] },
} as const;
const pageRun = (dir: string, detects: boolean) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: pageReplay(dir, detects) }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a dir that is no direction reads as ltr",
      why: "A provider keeps the direction it holds while <html> has no dir, or one such as auto.",
      edits: [
        {
          file: kernel,
          replace: '  return given === "ltr" || given === "rtl" ? given : held;',
          with: '  return given === "rtl" ? given : "ltr";',
        },
      ],
      steps: [kernelRun, pageRun("none", true)],
    },
    {
      name: "a toggle keeps the direction",
      why: "toggleDirection gives the other direction and writes it on <html>.",
      edits: [
        {
          file: kernel,
          replace: '  return held === "ltr" ? "rtl" : "ltr";',
          with: "  return held;",
        },
      ],
      steps: [kernelRun, pageRun("none", false)],
    },
    {
      name: "a control writes the page each time",
      why: "A dir written again with the value it has tells every observer of <html> of a change that never happened.",
      edits: [
        {
          file: kernel,
          replace: "  return given !== next;",
          with: "  return given !== next || given !== null;",
        },
      ],
      steps: [kernelRun],
    },
    {
      name: "the provider does not read the page when it mounts",
      why: "With detectDirection the provider takes the dir that <html> has at the mount.",
      edits: [
        {
          file: component,
          replace: "    if (props.detectDirection) readPage();",
          with: "    if (!props.detectDirection) return;",
        },
      ],
      steps: [pageRun("rtl", true)],
    },
    {
      name: "the provider follows the page without detectDirection",
      why: "Without detectDirection only the provider's own controls change what it holds.",
      edits: [
        {
          file: component,
          replace: "    props.detectDirection ? document.documentElement : undefined,",
          with: "    document.documentElement,",
        },
      ],
      steps: [pageRun("none", false)],
    },
    {
      name: "the model has a look write the direction of a value that is none",
      why: "The model's rule that a value that is no direction leaves the held one must fail when a look turns it to ltr.",
      edits: [
        {
          file: model,
          replace: "Read == IF page \\in Directions THEN page ELSE held",
          with: 'Read == IF page \\in Directions THEN page ELSE "ltr"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying: "Action property aValueThatIsNoDirectionLeavesTheHeldOne is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
    {
      name: "the model has a mount that ignores the page",
      why: "The model's rule that a provider that always detects holds the page's direction must fail when the mount reads nothing.",
      edits: [
        {
          file: model,
          replace: "  /\\ held' = IF detects THEN Read ELSE held",
          with: "  /\\ held' = held",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model },
          expect: {
            fail: [
              {
                file: model,
                saying:
                  "Invariant aProviderThatAlwaysDetectsHoldsThePagesDirection is violated",
              },
            ],
          },
        },
        kernelRun,
      ],
    },
  ],
});
