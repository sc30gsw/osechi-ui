import { skillChecks } from "#/scripts/skill-checks.ts";

const tabHold = "formal/focus/TabHold.tla.ts";
const tabStep = "formal/focus/TabStep.tla.ts";
const focusReturn = "formal/focus/FocusReturn.tla.ts";
const kernel = "packages/primitives/src/internal-focus-decisions.ts";
const trapTest = "packages/primitives/tests/create-focus-trap.browser.test.tsx";
const returnTest = "packages/primitives/tests/create-focus-return.browser.test.ts";
const seed = 1049353790;
const modelSteps = "model takes";
const tabHoldSteps = "every step the tab hold model takes";
const tabStepSteps = (key: string) => `every step the tab step model takes for ${key}, with each list`;
const focusReturnStep = (close: string) =>
  `the step the focus return model takes when the surface closes with focus ${close}: focus returns exactly when the model says`;

const inTheBrowser = (file: string) =>
  ({
    tool: "vitest",
    files: [file],
    testNamePattern: modelSteps,
    ...(file === trapTest ? { seed } : {}),
  }) as const;

type Model = typeof tabHold | typeof tabStep | typeof focusReturn;
const modelRun = (model: Model, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;

export default skillChecks({
  run: [
    { tool: "tlc", model: tabHold },
    { tool: "tlc", model: tabStep },
    { tool: "tlc", model: focusReturn },
    {
      tool: "vitest",
      files: [
        "tests/formal-typescript-models.test.ts",
        "tests/formal-kernels.test.ts",
        "packages/primitives/tests/internal-focus-decisions.test.ts",
      ],
    },
    { tool: "vitest", files: [trapTest, returnTest], testNamePattern: modelSteps, seed },
  ],
  breaks: [
    {
      name: "the outermost trap around focus holds Tab",
      why: "Of nested traps that hold focus, the innermost one holds Tab.",
      edits: [{ file: kernel, replace: "  return trapsAroundFocus.at(-1) === own;", with: "  return trapsAroundFocus.at(0) === own;" }],
      steps: [modelRun(tabHold, "anInnerTrapHoldsTabBeforeTheOneAroundIt")],
    },
    {
      name: "a trap that turns on takes focus that moved inside it meanwhile",
      why: "Focus that the page put inside the trap before the next task is where the page wants it.",
      edits: [{ file: kernel, replace: "  return now === before || !isInside(now);", with: "  return true;" }],
      steps: [modelRun(tabHold, "focusThatMovedInsideATrapAsItTurnsOnStays")],
    },
    {
      name: "the trap takes Tab wherever focus is",
      why: "A click or a script moves focus out freely, and Tab outside is the browser's.",
      edits: [{ file: "packages/primitives/src/create-focus-trap.ts", replace: "if (active === null || !holdsTab(container, trapsAround(active))) return undefined;", with: "if (active === null) return undefined;" }],
      steps: [
        { run: inTheBrowser(trapTest), expect: { fail: [{ file: trapTest, test: tabHoldSteps }] } },
      ],
    },
    {
      name: "Tab from an element that is no stop starts over at the first stop",
      why: "Tab from an element that takes focus but is no stop goes on from where that element is.",
      edits: [{ file: kernel, replace: "  const start = held === -1 ? Math.max(order.findIndex(isPast), 0) : held + 1;", with: "  const start = held + 1;" }],
      steps: [modelRun(tabStep, "tabWrapsOnlyPastTheLastStop")],
    },
    {
      name: "Shift+Tab moves forwards",
      why: "Shift+Tab goes to the stop before.",
      edits: [{ file: "packages/primitives/src/create-focus-trap.ts", replace: "tabTargetsFrom(container, active, event.shiftKey)", with: "tabTargetsFrom(container, active, false)" }],
      steps: [
        { run: inTheBrowser(trapTest), expect: { fail: [{ file: trapTest, test: tabStepSteps("Shift+Tab") }] } },
      ],
    },
    {
      name: "a stop that refuses focus counts as taken",
      why: "Each move is confirmed, so a stop that does not take focus is passed over for the next, and focus stays when none does.",
      edits: [
        {
          file: kernel,
          replace: "    if (takes(candidate)) return candidate;",
          with: "    takes(candidate);\n    return candidate;",
        },
      ],
      steps: [modelRun(tabStep, "tabLandsOnlyOnAStopThatTakesFocus")],
    },
    {
      name: "a close returns focus the user moved elsewhere",
      why: "Focus the user put on an element outside the surface stays there, so what they type next reaches it.",
      edits: [
        {
          file: kernel,
          replace: '  return at !== "elsewhere" && shouldReturnFocus();',
          with: "  return shouldReturnFocus();",
        },
      ],
      steps: [modelRun(focusReturn, "focusTheUserMovedElsewhereStays")],
    },
    {
      name: "focus inside a surface that was not given counts as inside it",
      why: "Without the surface's element, createFocusReturn cannot tell focus inside the surface from focus the user moved, so it leaves it.",
      edits: [
        {
          file: "packages/primitives/src/create-focus-return.ts",
          replace:
            '  return surface !== undefined && containsComposed(surface, focused) ? "inside" : "elsewhere";',
          with: '  return containsComposed(surface ?? page.body, focused) ? "inside" : "elsewhere";',
        },
      ],
      steps: [
        {
          run: inTheBrowser(returnTest),
          expect: {
            fail: [
              {
                file: returnTest,
                test: focusReturnStep("inside the surface, no surface given and shouldReturnFocus on"),
              },
            ],
          },
        },
      ],
    },
    {
      name: "Tab past the last stop goes to the near end",
      why: "Tab from the last stop starts again at the far end of the trap.",
      edits: [
        {
          file: kernel,
          replace: '...order.slice(0, start)]',
          with: '...order.slice(0, start).toReversed()]',
        },
      ],
      steps: [modelRun(tabStep, "aWrapReachesTheFarEnd")],
    },
  ],
});
