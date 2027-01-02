import { skillChecks } from "#/scripts/skill-checks.ts";

const model = "formal/menubar/Menubar.tla.ts";
const kernel = "packages/core/src/menubar-states.ts";
const page = "packages/core/tests/menubar-model.browser.test.tsx";
const casesOf = (loop: boolean, owned: boolean) =>
  `loop ${loop} and an app that holds openIndex ${owned}`;
const onThePage = (trigger: string) =>
  `every step the Menubar model takes with trigger ${trigger}, ${casesOf(true, true)} shows the open menu, what opened it, the target Tab reaches and where the focus is as the model says`;

const pageBreak = (
  name: string,
  why: string,
  file: string,
  replace: string,
  by: string,
  test: string,
) => ({
  name,
  why,
  edits: [{ file, replace, with: by }],
  steps: [
    {
      run: { tool: "vitest" as const, files: [page], testNamePattern: test },
      expect: { fail: [{ file: page, test }] },
    },
  ],
});

const ruleBreak =
  (file: string) => (name: string, why: string, replace: string, by: string, rule: string) => ({
    name,
    why,
    edits: [{ file, replace, with: by }],
    steps: [
      { run: { tool: "tlc" as const, model }, expect: { fail: [{ file: model, saying: rule }] } },
    ],
  });
const kernelBreak = ruleBreak(kernel);
const modelBreak = ruleBreak(model);

export default skillChecks({
  run: [
    { tool: "tlc", model },
    { tool: "vitest", files: ["tests/formal-kernels.test.ts"] },
    ...[true, false].flatMap((loop) =>
      [true, false].map(
        (owned) =>
          ({ tool: "vitest", files: [page], testNamePattern: casesOf(loop, owned) }) as const,
      ),
    ),
  ],
  breaks: [
    kernelBreak(
      "a press closes the menu that the pointer has just opened",
      "The pointer opens the menu on its way to the press, so the first press keeps it.",
      'state.open === menu && state.source !== "hover"',
      "state.open === menu",
      "aPressKeepsAMenuThatThePointerOpened",
    ),
    kernelBreak(
      "the pointer opens a menu before any press",
      "With the click trigger the pointer only goes on from an open menu.",
      'if (trigger === "click" && !switches) return state;',
      "",
      "thePointerOpensOnlyOnHoverOrAfterAPress",
    ),
    kernelBreak(
      "the pointer takes the focus of the page",
      "A user who writes elsewhere keeps the focus while the pointer crosses the bar.",
      'return holdsTheFocus ? { ...opened, focus: { menu, on: "target" } } : opened;',
      'return { ...opened, focus: { menu, on: "target" } };',
      "thePointerTakesNoFocusOfThePage",
    ),
    kernelBreak(
      "the open menu stays behind when the focus moves on",
      "While a menu is open, the menu of the focused target is the open one.",
      '...(switches ? menubarOpen(menu, "click") : { ...state, active: menu }),',
      "...{ ...state, active: menu },",
      "anOpenMenuFollowsTheFocus",
    ),
    kernelBreak(
      "Tab reaches a disabled menu",
      "The one target that Tab reaches can take the focus.",
      "if (open !== null && disabled[open] === false) return open;",
      "if (open !== null) return open;",
      "theTabStopIsEnabled",
    ),
    kernelBreak(
      "Tab in a menu leaves the focus in the list that it closes",
      "The focus goes to the target, so that Tab goes on from there.",
      'return { ...menubarClose(state), focus: { menu, on: "target" }, prevents: false };',
      "return { ...menubarClose(state), prevents: false };",
      "aClosedMenuGivesItsFocusToItsTarget",
    ),
    pageBreak(
      "an app's refusal is taken for its answer",
      "A menu whose opening the app refuses is not the one that the pointer opened.",
      "packages/core/src/create-menubar-state.ts",
      "return before === open() ? before : null;",
      "return before;",
      onThePage("hover"),
    ),
    pageBreak(
      "a menu that the app closes keeps the focus in its hidden items",
      "The app closes a menu without a key, and the focus still goes to the target.",
      "packages/core/src/menubar-menu.tsx",
      "if (heldTheFocus && isStillThere)",
      "if (heldTheFocus && !isStillThere)",
      onThePage("click"),
    ),
    modelBreak(
      "the model's owned menu opens by itself",
      "The model's rule that only its app moves an owned menu must fail when a press moves it.",
      "const takes = !owned || grants || opens === open;",
      "const takes = true;",
      "onlyItsAppMovesAnOwnedMenu",
    ),
  ],
});
