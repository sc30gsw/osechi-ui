import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/menu/Menu.tla.ts";
const kernel = "packages/core/src/menu-states.ts";
const menu = "packages/core/src/menu.tsx";
const page = "packages/core/tests/menu-model.browser.test.tsx";
const keys = "packages/core/tests/menu.browser.test.tsx";
const closedItem = "an item that code presses in a closed menu that keeps it calls no onClose";
const pageReplay =
  "every step the Menu model takes with trigger click-hover, delays true and an app that agrees true shows the menu and calls onOpen and onClose as the model says";

const modelRun = (saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pageRun = {
  run: { tool: "vitest", files: [page] },
  expect: { fail: [{ file: page, test: pageReplay }] },
} as const;

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    { tool: "vitest", files: [page] },
  ],
  breaks: [
    {
      name: "a pointer that leaves the target closes a menu that a press holds",
      why: "With click-hover a press keeps the menu open while the pointer is away.",
      edits: [
        {
          file: kernel,
          replace: '  const stays = ask === "target-leave" && pinned;',
          with: '  const stays = ask === "target-leave" && pinned && !opened;',
        },
      ],
      steps: [modelRun("aPinnedMenuStaysWhenThePointerLeavesItsTarget")],
    },
    {
      name: "a disabled menu answers",
      why: "A disabled menu opens for nothing.",
      edits: [
        {
          file: kernel,
          replace: '  if (disabled) return { does: "nothing", pinned: state.pinned };\n',
          with: "",
        },
      ],
      steps: [modelRun("aDisabledMenu")],
    },
    {
      name: "a menu that closes leaves the opening that waits",
      why: "An item that is pressed closes the menu for good.",
      edits: [{ file: menu, replace: "    hover.clearTimeouts();\n", with: "" }],
      steps: [pageRun],
    },
    {
      name: "a menu that is closed closes",
      why: "The callbacks tell a change only.",
      edits: [
        {
          file: menu,
          replace: "    if (untrack(() => latest(opened)) === next) return;\n",
          with: "",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [keys] },
          expect: { fail: [{ file: keys, test: closedItem }] },
        },
      ],
    },
  ],
});
