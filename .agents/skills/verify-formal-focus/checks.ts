import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const tabHold = formalModels.tabHold;
const tabStep = formalModels.tabStep;
const focusReturn = formalModels.focusReturn;
const kernel = "packages/primitives/src/internal-focus-decisions.ts";
const differential = "tests/formal-differential.test.ts";
const trapTest = "packages/primitives/tests/create-focus-trap.browser.test.tsx";
const returnTest = "packages/primitives/tests/create-focus-return.browser.test.ts";
const seed = 1049353790;
const modelSteps = "model takes";
const tabHoldReplay =
  "the tab hold model takes, from each state it reaches, the trap that holdsTab in packages/primitives/src/internal-focus-decisions.ts gives Tab to, or the browser";
const tabStepReplay =
  "the tab step model takes, from each place focus is at, the stop that tabTargets and firstTaking in packages/primitives/src/internal-focus-decisions.ts give focus";
const focusReturnReplay =
  "the focus return model takes, from each place focus is at the close, the decision that returnsFocus in packages/primitives/src/internal-focus-decisions.ts gives";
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

export default skillChecks({
  run: [
    { tool: "tlc", model: tabHold },
    { tool: "tlc", model: tabStep },
    { tool: "tlc", model: focusReturn },
    {
      tool: "vitest",
      files: [
        differential,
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
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabHoldReplay }] } },
        { run: inTheBrowser(trapTest), expect: { fail: [{ file: trapTest, test: tabHoldSteps }] } },
      ],
    },
    {
      name: "a trap that turns on takes focus that moved inside it meanwhile",
      why: "Focus that the page put inside the trap before the next task is where the page wants it.",
      edits: [{ file: kernel, replace: "  return now === before || !isInside(now);", with: "  return true;" }],
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabHoldReplay }] } },
        { run: inTheBrowser(trapTest), expect: { fail: [{ file: trapTest, test: tabHoldSteps }] } },
      ],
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
      steps: [
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabStepReplay }] } },
        { run: inTheBrowser(trapTest), expect: { fail: [{ file: trapTest, test: tabStepSteps("Tab") }] } },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: tabStepReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: { fail: [{ file: trapTest, test: tabStepSteps("Tab") }] },
        },
      ],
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
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: focusReturnReplay }] },
        },
        {
          run: inTheBrowser(returnTest),
          expect: {
            fail: [
              {
                file: returnTest,
                test: focusReturnStep("on an element outside, the surface given and shouldReturnFocus on"),
              },
            ],
          },
        },
      ],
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
      name: "the model gives Tab to the outer trap while the inner one is on",
      why: "The model's rule that an inner trap holds Tab before the one around it must fail when the outer one does.",
      edits: [{ file: tabHold, replace: "  ELSE IF \"inner\" \\in OnAround THEN \"inner\"", with: "  ELSE IF \"outer\" \\in OnAround THEN \"outer\"" }],
      steps: [
        { run: { tool: "tlc", model: tabHold }, expect: { fail: [{ file: tabHold, saying: "Invariant anInnerTrapHoldsTabBeforeTheOneAroundIt is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabHoldReplay }] } },
      ],
    },
    {
      name: "the model takes focus that moved inside the trap as it turned on",
      why: "The model's rule that such focus stays must fail when the trap takes it.",
      edits: [{ file: tabHold, replace: "  /\\ focus' = IF trap \\in Around(place) THEN place ELSE trap", with: "  /\\ focus' = trap" }],
      steps: [
        { run: { tool: "tlc", model: tabHold }, expect: { fail: [{ file: tabHold, saying: "Action property focusThatMovedInsideATrapAsItTurnsOnStays is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabHoldReplay }] } },
      ],
    },
    {
      name: "the model wraps to the near end",
      why: "The model's rule that a wrap reaches the far end must fail when it goes to the near one.",
      edits: [{ file: tabStep, replace: "  ELSE Nearest(Others)", with: "  ELSE IF backwards THEN Least(Others) ELSE Greatest(Others)" }],
      steps: [
        { run: { tool: "tlc", model: tabStep }, expect: { fail: [{ file: tabStep, saying: "Invariant aWrapReachesTheFarEnd is violated" }] } },
        { run: { tool: "vitest", files: [differential] }, expect: { fail: [{ file: differential, test: tabStepReplay }] } },
      ],
    },
    {
      name: "the model returns focus the user moved elsewhere",
      why: "The model's rule that focus the user moved elsewhere stays must fail when a close returns it.",
      edits: [
        {
          file: focusReturn,
          replace: '  \\/ focus \\in {"nothing", "body"}',
          with: '  \\/ focus \\in {"nothing", "body", "elsewhere"}',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: focusReturn },
          expect: {
            fail: [
              { file: focusReturn, saying: "Invariant focusTheUserMovedElsewhereStays is violated" },
            ],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: focusReturnReplay }] },
        },
      ],
    },
  ],
});
