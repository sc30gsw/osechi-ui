import { skillChecks } from "#/scripts/skill-checks.ts";

const longPress = "formal/press-drag/LongPress.tla.ts";
const drag = "formal/press-drag/Drag.tla.ts";
const floatingWindow = "formal/press-drag/FloatingWindow.tla.ts";
const holdRepeat = "formal/press-drag/HoldRepeat.tla.ts";
const sources = "packages/primitives/src";
const pages = {
  "long press": "packages/primitives/tests/create-long-press.browser.test.ts",
  drag: "packages/primitives/tests/create-drag.browser.test.ts",
  "floating window": "packages/primitives/tests/create-floating-window.browser.test.ts",
  "hold repeat": "packages/primitives/tests/create-hold-repeat.browser.test.ts",
} as const;

type Name = keyof typeof pages;

const pageRun = (name: Name, test: string) =>
  ({
    run: { tool: "vitest", files: [pages[name]], testNamePattern: "model takes" },
    expect: {
      fail: [{ file: pages[name], test: `every step the ${name} model takes ${test}` }],
    },
  }) as const;
const modelRun = (model: `formal/${string}.tla.ts`, saying: string) =>
  ({
    run: { tool: "tlc", model },
    expect: { fail: [{ file: model, saying }] },
  }) as const;
const pressPage = pageRun(
  "long press",
  "calls what the model says, with presses that end by mouseup and touchend",
);
const dragPage = pageRun(
  "drag",
  'calls the handler as the model says, with {"axis":"lock","filterTaps":true,"threshold":2}',
);
const windowPage = pageRun(
  "floating window",
  'puts the window where the model says and calls what it says, with {"axis":"x","constrained":true}',
);
const holdPage = pageRun(
  "hold repeat",
  "calls what the model says, and waits only where it does",
);

export default skillChecks({
  run: [
    { tool: "tlc", model: longPress },
    { tool: "tlc", model: drag },
    { tool: "tlc", model: floatingWindow },
    { tool: "tlc", model: holdRepeat },
    { tool: "vitest", files: ["tests/formal-typescript-models.test.ts", "tests/formal-kernels.test.ts"] },
    {
      tool: "vitest",
      files: Object.values(pages),
      testNamePattern: "model",
    },
  ],
  breaks: [
    {
      name: "an input that events no longer names cannot end its press",
      why: "A page that changes events during a press would leave it pressed for good.",
      edits: [
        {
          file: `${sources}/internal-long-press-decisions.ts`,
          replace:
            "  if (signal.input !== press.input && !events.includes(signal.input)) return unchanged;",
          with: "  if (!events.includes(signal.input)) return unchanged;",
        },
      ],
      steps: [modelRun(longPress, "theInputThatStartedAPressEndsIt"), pressPage],
    },
    {
      name: "the browser's cancel of a touch does not end the press",
      why: "A touch that turns into a scroll ends with touchcancel, and a press that goes on would call the handler during the scroll.",
      edits: [
        {
          file: `${sources}/create-long-press.ts`,
          replace: '  touch: ["touchend", "touchcancel"],',
          with: '  touch: ["touchend"],',
        },
      ],
      steps: [
        pageRun(
          "long press",
          "calls what the model says, with presses that end by mouseleave and touchcancel",
        ),
      ],
    },
    {
      name: "a drag forgets the axis it locked to",
      why: "A drag that follows one axis would jump to the other as the pointer moves back.",
      edits: [
        {
          file: `${sources}/internal-drag-decisions.ts`,
          replace: '  if (rules.axis !== "lock" || locked !== undefined) return locked;',
          with: '  if (rules.axis !== "lock") return locked;',
        },
      ],
      steps: [modelRun(drag, "aDragLocksToTheAxisItMovesAlong"), dragPage],
    },
    {
      name: "cancel leaves the gesture going",
      why: "A handler that cancels the drag must hear nothing more of it.",
      edits: [
        {
          file: `${sources}/create-drag.ts`,
          replace: "        if (!state.gesture) return;\n        drop();",
          with: "        if (!state.gesture) return;",
        },
      ],
      steps: [dragPage],
    },
    {
      name: "a drag of a window ignores its axis",
      why: "A window that moves along one axis must keep the other in a drag.",
      edits: [
        {
          file: `${sources}/internal-floating-window-decisions.ts`,
          replace: '    y: axis === "x" ? from.y : asked.y,',
          with: "    y: asked.y,",
        },
      ],
      steps: [modelRun(floatingWindow, "itGoesWhereItIsAskedAndStaysInItsRoom"), windowPage],
    },
    {
      name: "a drag goes on after enabled turns false",
      why: "A page that turns the drag off expects the window to stop following the pointer.",
      edits: [
        {
          file: `${sources}/create-floating-window.ts`,
          replace: "      if (!enabled) placement.window?.endLater();\n",
          with: "",
        },
      ],
      steps: [windowPage],
    },
    {
      name: "a constraint that turns on leaves the window where it is",
      why: "A window outside the viewport would stay out of reach until something else moved it.",
      edits: [
        {
          file: `${sources}/create-floating-window.ts`,
          replace: "      placement.window?.keep();\n",
          with: "",
        },
      ],
      steps: [
        pageRun(
          "floating window",
          'puts the window where the model says and calls what it says, with {"axis":"free","constrained":false}',
        ),
      ],
    },
    {
      name: "a viewport that shrinks leaves the window where it is",
      why: "A window at the right edge would be out of reach once the browser's window gets smaller.",
      edits: [
        {
          file: `${sources}/create-floating-window.ts`,
          replace: '      watchViewport(element, keepWhileOwned),\n',
          with: "",
        },
      ],
      steps: [windowPage],
    },
    {
      name: "every wait of a hold is the interval",
      why: "A short press would run twice, because the wait after the first run is what tells a press from a hold.",
      edits: [
        {
          file: `${sources}/internal-hold-repeat-decisions.ts`,
          replace: 'const wait = hold.count === 0 ? "delay" : "interval";',
          with: 'const wait = "interval";',
        },
      ],
      steps: [modelRun(holdRepeat, "theFirstWaitIsTheDelay"), holdPage],
    },
    {
      name: "a hold goes on waiting after its callback stopped it",
      why: "A callback that stops the hold at a limit would run again past it.",
      edits: [
        {
          file: `${sources}/internal-hold-repeat.ts`,
          replace: "    if (state.hold !== hold) return;\n",
          with: "",
        },
        {
          file: `${sources}/internal-hold-repeat.ts`,
          replace: "state.hold === hold ? waitsAfter(hold.count + 1) : undefined",
          with: "waitsAfter(hold.count + 1)",
        },
      ],
      steps: [holdPage],
    },
    {
      name: "a stop tells nothing to its hold",
      why: "A page that shows a pressed button would show it for good after a silent stop.",
      edits: [
        {
          file: `${sources}/internal-hold-repeat-decisions.ts`,
          replace: 'calls: hold.held ? ["onStop"] : [],',
          with: "calls: [],",
        },
      ],
      steps: [modelRun(holdRepeat, "eachSignalMakesItsCallsInOrder")],
    },
    {
      name: "a second finger starts a press inside another",
      why: "One press goes on at a time, so the handler hears one start for each end.",
      edits: [
        {
          file: `${sources}/internal-long-press-decisions.ts`,
          replace: '  if (signal.type === "start") return unchanged;',
          with: '  if (signal.type === "start") {\n    return { press: { phase: "pressed", input: signal.input }, call: "onStart" };\n  }',
        },
      ],
      steps: [modelRun(longPress, "aListedInputStartsAPressOfItsOwn")],
    },
    {
      name: "a press under the threshold is told",
      why: "With a threshold, the handler hears nothing until the pointer has moved that far.",
      edits: [
        {
          file: `${sources}/internal-drag-decisions.ts`,
          replace: "  const active = furthest(thresholdOf(rules)) === 0;",
          with: "  const active = furthest(thresholdOf(rules)) >= 0;",
        },
      ],
      steps: [modelRun(drag, "aPressIsToldOnlyWithNoThreshold")],
    },
    {
      name: "the floating window model starts a drag inside another",
      why: "The model's rule that a drag starts once must fail when a second press starts one.",
      edits: [
        {
          file: floatingWindow,
          replace: '  called = dragging ? "none" : "onDragStart";',
          with: '  called = "onDragStart";',
        },
      ],
      steps: [modelRun(floatingWindow, "aDragStartsOnce")],
    },
    {
      name: "the floating window model moves with no drag",
      why: "The model's rule that a pointer moves a window only in a drag must fail when every move does.",
      edits: [
        {
          file: floatingWindow,
          replace: "  if (dragging) go(left, top);\n  else ignore();",
          with: "  go(left, top);",
        },
      ],
      steps: [modelRun(floatingWindow, "aPointerMovesItOnlyInADrag")],
    },
  ],
});
