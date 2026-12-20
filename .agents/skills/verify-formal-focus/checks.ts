import { formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const trapStack = formalModels.trapStack;
const bringBack = formalModels.bringBack;
const focusReturn = formalModels.focusReturn;
const kernel = "packages/primitives/src/internal-focus-decisions.ts";
const differential = "tests/formal-differential.test.ts";
const trapTest = "packages/primitives/tests/create-focus-trap.browser.test.tsx";
const returnTest = "packages/primitives/tests/create-focus-return.browser.test.ts";
const seed = 1049353790;
const modelSteps = "model takes";
const trapStackReplay =
  "the trap stack model takes, from each state it reaches, the newer traps each trap counts and the traps that guard that newerAfter and guards in packages/primitives/src/internal-focus-decisions.ts give for each trap turned on or off";
const bringBackReplay =
  "the bring back model takes, from each landing, the place that bringBackEdge and firstTaking in packages/primitives/src/internal-focus-decisions.ts give focus";
const focusReturnReplay =
  "the focus return model takes, from each place focus is at the close, the decision that returnsFocus in packages/primitives/src/internal-focus-decisions.ts gives";
const trapStackSteps = "every step the trap stack model takes with";
const bringBackSteps = (landing: string) =>
  `every step the bring back model takes for focus that lands ${landing}, with each list of up to three stops`;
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
    { tool: "tlc", model: trapStack },
    { tool: "tlc", model: bringBack },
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
      name: "a trap counts its own activation as a newer trap",
      why: "A trap tells its own activation from another's by its token, so the trap turned on last guards.",
      edits: [
        {
          file: kernel,
          replace: "  return signal.activated === own || newer.has(signal.activated)",
          with: "  return newer.has(signal.activated)",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: trapStackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: { fail: [{ file: trapTest, test: trapStackSteps }] },
        },
      ],
    },
    {
      name: "a trap turned off stays counted by the traps under it",
      why: "Turning the newest trap off hands guarding back to the trap turned on before it.",
      edits: [
        {
          file: kernel,
          replace: "    if (!newer.has(signal.released)) return newer;",
          with: "    return newer;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: trapStackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: { fail: [{ file: trapTest, test: trapStackSteps }] },
        },
      ],
    },
    {
      name: "the trap hears its own activation under a token that is not its own",
      why: "createFocusTrap must hand the kernel the token it dispatched, or it takes its own activation for a newer trap and never guards.",
      edits: [
        {
          file: "packages/primitives/src/create-focus-trap.ts",
          replace: "      stack.newer = newerAfter(stack.newer, token, { activated: detail });",
          with: "      stack.newer = newerAfter(stack.newer, Symbol(activated), { activated: detail });",
        },
      ],
      steps: [
        {
          run: inTheBrowser(trapTest),
          expect: { fail: [{ file: trapTest, test: trapStackSteps }] },
        },
      ],
    },
    {
      name: "focus that lands before the trap goes to its first stop",
      why: "Shift+Tab out of the first stop lands before the trap, so focus wraps to the last stop.",
      edits: [
        {
          file: kernel,
          replace:
            '  return landing.side === "before" && !landing.fromOutsideThePage ? "last" : "first";',
          with: '  return "first";',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: bringBackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: {
            fail: [{ file: trapTest, test: bringBackSteps("before the trap that guards, from the container") }],
          },
        },
      ],
    },
    {
      name: "focus from outside the page that lands before the trap goes to its last stop",
      why: "Focus that comes back from the browser's own controls has no direction, so it lands on the first stop.",
      edits: [
        {
          file: kernel,
          replace:
            '  return landing.side === "before" && !landing.fromOutsideThePage ? "last" : "first";',
          with: '  return landing.side === "before" ? "last" : "first";',
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: bringBackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: {
            fail: [
              {
                file: trapTest,
                test: bringBackSteps("before the trap that guards, with nothing focused before it"),
              },
            ],
          },
        },
      ],
    },
    {
      name: "a trap that holds focus moves it to an edge",
      why: "Focus that moves inside the trap stays where the user or the engine put it.",
      edits: [
        {
          file: kernel,
          replace: '  if (!landing.guards || landing.side === "inside") return undefined;',
          with: "  if (!landing.guards) return undefined;",
        },
      ],
      steps: [
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: bringBackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: {
            fail: [{ file: trapTest, test: bringBackSteps("inside the trap that guards, from the container") }],
          },
        },
      ],
    },
    {
      name: "a stop that refuses focus counts as taken",
      why: "Each move is confirmed, so a stop that does not take focus is passed over for the next, and the container takes focus when none does.",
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
          expect: { fail: [{ file: differential, test: bringBackReplay }] },
        },
        {
          run: inTheBrowser(trapTest),
          expect: {
            fail: [{ file: trapTest, test: bringBackSteps("after the trap that guards, from the container") }],
          },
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
      name: "the model lets a trap hear the traps of another document",
      why: "The model's rule that a trap counts only the traps of its own document must fail when it counts another's.",
      edits: [
        {
          file: trapStack,
          replace: "                 IF other \\in on /\\ doc[other] = doc[trap] THEN newer[other] \\cup {trap}",
          with: "                 IF other \\in on THEN newer[other] \\cup {trap}",
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: trapStack },
          expect: {
            fail: [{ file: trapStack, saying: "Invariant oneTrapGuardsWhileAnyIsOn is violated" }],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: trapStackReplay }] },
        },
      ],
    },
    {
      name: "the model brings focus that lands before the trap to the first stop",
      why: "The model's rule that focus landing before the trap goes to the last stop that takes it must fail when it goes to the first.",
      edits: [
        {
          file: bringBack,
          replace: '  ELSE IF side = "before" /\\ ~fromOutsideThePage THEN "last"',
          with: '  ELSE IF side = "before" /\\ ~fromOutsideThePage THEN "first"',
        },
      ],
      steps: [
        {
          run: { tool: "tlc", model: bringBack },
          expect: {
            fail: [{ file: bringBack, saying: "Invariant theLastStopForBefore is violated" }],
          },
        },
        {
          run: { tool: "vitest", files: [differential] },
          expect: { fail: [{ file: differential, test: bringBackReplay }] },
        },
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
