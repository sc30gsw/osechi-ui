import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/direction/Direction.tla.ts";
const kernel = "packages/core/src/direction-states.ts";
const component = "packages/core/src/direction.tsx";
const page = "packages/core/tests/direction-model.browser.test.tsx";
const pageReplay = (dir: string, detects: boolean) =>
  `every step the direction model takes from dir ${dir} on <html>, initialDirection ltr and detectDirection ${detects} gives the direction and the dir the model says`;

const pageRun = (dir: string, detects: boolean) =>
  ({
    run: { tool: "vitest", files: [page] },
    expect: { fail: [{ file: page, test: pageReplay(dir, detects) }] },
  }) as const;

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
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
      steps: [modelRun("aValueThatIsNoDirectionLeavesTheHeldOne")],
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
      steps: [modelRun("aToggleGivesTheOtherDirection")],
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
      steps: [modelRun("aControlWritesOnlyAChange")],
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
  ],
});
