import { type FormalModel, formalModels } from "#/scripts/formal-verification.ts";
import { skillChecks } from "#/scripts/skill-checks.ts";

const { drag, floatingWindow, holdRepeat, longPress } = formalModels;
const sources = "packages/primitives/src";
const differential = "tests/formal-press-drag-differential.test.ts";
const pages = {
  "long press": "packages/primitives/tests/create-long-press.browser.test.ts",
  drag: "packages/primitives/tests/create-drag.browser.test.ts",
  "floating window": "packages/primitives/tests/create-floating-window.browser.test.ts",
  "hold repeat": "packages/primitives/tests/create-hold-repeat.browser.test.ts",
} as const;

type Name = keyof typeof pages;

const kernelRun = (name: Name) =>
  ({
    run: { tool: "vitest", files: [differential] },
    expect: {
      fail: [
        {
          file: differential,
          test: `the ${name} model takes, from each state it reaches, the steps that its kernel gives, and not those of a broken kernel`,
        },
      ],
    },
  }) as const;
const pageRun = (name: Name, test: string) =>
  ({
    run: { tool: "vitest", files: [pages[name]], testNamePattern: "model takes" },
    expect: {
      fail: [{ file: pages[name], test: `every step the ${name} model takes ${test}` }],
    },
  }) as const;
const tlcRun = (model: FormalModel, saying: string) =>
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
    { tool: "vitest", files: [differential, "tests/formal-kernels.test.ts"] },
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
      steps: [kernelRun("long press"), pressPage],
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
      steps: [kernelRun("drag"), dragPage],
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
      steps: [kernelRun("floating window"), windowPage],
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
      steps: [kernelRun("hold repeat"), holdPage],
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
      name: "the hold repeat model tells no hold its stop",
      why: "The model's rule that every hold is told its stop must fail when a stop is silent.",
      edits: [
        {
          file: holdRepeat,
          replace: 'stop == Ends(IF held THEN <<"onStop">> ELSE <<>>) /\\ TRUE',
          with: 'stop == Ends(<<>>) /\\ TRUE',
        },
      ],
      steps: [
        tlcRun(holdRepeat, "Action property everyHoldIsToldItsStop is violated"),
        kernelRun("hold repeat"),
      ],
    },
    {
      name: "the long press model lets a press start inside another",
      why: "The model's rule that one press goes on at a time must fail when a second finger starts one.",
      edits: [
        {
          file: longPress,
          replace: 'IF phase = "idle" /\\ listed[by] THEN Become("pressed", by, "onStart")',
          with: 'IF listed[by] THEN Become("pressed", by, "onStart")',
        },
      ],
      steps: [
        tlcRun(longPress, "Action property aPressNeverStartsInsideAnother is violated"),
        kernelRun("long press"),
      ],
    },
    {
      name: "the drag model tells a press under the threshold",
      why: "The model's rule that a press under the threshold moves nothing must fail when the press is told.",
      edits: [
        {
          file: drag,
          replace: "  /\\ called' = IF threshold = 0\n",
          with: "  /\\ called' = IF TRUE\n",
        },
      ],
      steps: [
        tlcRun(drag, "Action property aPressUnderTheThresholdMovesNothing is violated"),
        kernelRun("drag"),
      ],
    },
    {
      name: "the floating window model starts a drag inside another",
      why: "The model's rule that a drag starts once must fail when a second press starts one.",
      edits: [
        {
          file: floatingWindow,
          replace: "press ==\n  IF dragging THEN Ignored",
          with: "press ==\n  IF FALSE THEN Ignored",
        },
      ],
      steps: [
        tlcRun(floatingWindow, "Action property aDragStartsOnce is violated"),
        kernelRun("floating window"),
      ],
    },
    {
      name: "the floating window model moves with no drag",
      why: "The model's rule that a pointer moves a window only in a drag must fail when every move does.",
      edits: [
        {
          file: floatingWindow,
          replace: "Move(left, top) ==\n  IF ~dragging THEN Ignored",
          with: "Move(left, top) ==\n  IF FALSE THEN Ignored",
        },
      ],
      steps: [
        tlcRun(floatingWindow, "Action property aPointerMovesItOnlyInADrag is violated"),
        kernelRun("floating window"),
      ],
    },
  ],
});
