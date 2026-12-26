import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import {
  keptAccordion,
  modelledAccordion,
} from "#/apps/playground/src/sections/accordion-setups.ts";
import { accordionModel, accordionStartOf } from "#/formal/accordion/setups.ts";
import { nextIndex } from "#/packages/core/src/combobox-states.ts";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { timingAfter } from "#/packages/form/src/internal-timing.ts";
import { disagreementsOf } from "#/scripts/formal/differential.ts";
import type { StateGraph } from "#/scripts/formal/state-graph.ts";
import { checkedGraph, runTlc } from "#/scripts/formal/tlc.ts";
import { stringIn } from "#/scripts/formal/tla-value.ts";
import {
  accordionSuccessors,
  buttonStatesSuccessors,
  clickOutsideSuccessors,
  collapseSuccessors,
  controlledTabsSuccessors,
  focusReturnSuccessors,
  focusWithinSuccessors,
  headroomGoingLive,
  headroomSuccessors,
  inputStatesSuccessors,
  modalStackSuccessors,
  modalSuccessors,
  rovingSuccessors,
  stepOverSuccessors,
  colorSchemeSuccessors,
  nestedSchemeSuccessors,
  seamSuccessors,
  transitionStopSuccessors,
  tabHoldSuccessors,
  tabStepSuccessors,
  validationTimingSuccessors,
} from "#/tests/support/formal-successors.ts";
import { comboboxSuccessors } from "#/tests/support/formal-combobox-successors.ts";
import { repositoryRoot } from "#/scripts/repository-root.ts";
import { formalModels, type FormalModel } from "#/scripts/formal-verification.ts";

const rovingList = formalModels.rovingList;
const stepOver = formalModels.stepOver;
const controlledTabs = formalModels.controlledTabs;
const buttonStates = formalModels.buttonStates;
const collapse = formalModels.collapse;
const accordion = accordionModel;
const inputStates = formalModels.inputStates;
const modalStack = formalModels.modalStack;
const modal = formalModels.modal;
const transitionStop = formalModels.transitionStop;
const validationTiming = formalModels.validationTiming;
const seam = formalModels.seam;
const colorScheme = formalModels.colorScheme;
const nestedScheme = formalModels.nestedScheme;
const tabHold = formalModels.tabHold;
const tabStep = formalModels.tabStep;
const focusReturn = formalModels.focusReturn;
const focusWithin = formalModels.focusWithin;
const clickOutside = formalModels.clickOutside;
const headroom = formalModels.headroom;
const combobox = formalModels.combobox;

type Model = FormalModel;

const graphs = new Map<Model, Promise<StateGraph>>();

function graphOf(model: Model): Promise<StateGraph> {
  const known = graphs.get(model);
  if (known !== undefined) return known;
  const checked = checkedGraph(model);
  graphs.set(model, checked);
  return checked;
}

const reachedStates: [Model, number][] = [
  [rovingList, 32_880],
  [stepOver, 8_352],
];

test.each(reachedStates)("TLC passes %s and reaches %i states", async (model, reached) => {
  expect((await graphOf(model)).states.size).toBe(reached);
});

test("TLC passes ControlledTabs and reaches 6834 states: a list of 2 to 4 tabs, one that wraps or not, an app that follows or holds, a refused tab or none, a list that deselects or keeps a tab, a value, the focused tab and the request the app has not heard, whether a user or an agent made it", async () => {
  expect((await graphOf(controlledTabs)).states.size).toBe(6834);
});

test(
  "TLC passes ButtonStates and reaches 64 states: 16 combinations of props, phase and focus without disabled, each after 3 last events, and 8 with disabled, each after 2",
  { tags: ["rule:restated-model-button-states-tied"] },
  async () => {
    expect((await graphOf(buttonStates)).states.size).toBe(64);
  },
);

test(
  "TLC passes InputStates and reaches 1920 states: 8 setups of 3 fixed boolean props, each with 5 lists of mounted Inputs in the order they mounted, 3 values of withAsterisk and 2 of each of required, error, success and invalid",
  { tags: ["rule:restated-model-input-states-tied"] },
  async () => {
    expect((await graphOf(inputStates)).states.size).toBe(1920);
  },
);

test(
  "the input states model takes, from each state it reaches, the steps that the kernel in packages/core/src/input-states.ts gives",
  { tags: ["rule:restated-model-input-states-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(inputStates), inputStates, inputStatesSuccessors)).toEqual(
      [],
    );
  },
);

test(
  "the roving list model takes, from each state it reaches, the steps that formal/tabs/roving-list.ts gives",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(rovingList), rovingList, rovingSuccessors)).toEqual([]);
  },
);

test(
  "the controlled tabs model takes, from each state it reaches, the steps that tests/support/formal-successors.ts restates for a click, a key and the app, and the request reachesTheApp in packages/core/src/tabs-request.ts lets through for an agent that sets the value",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(controlledTabs), controlledTabs, controlledTabsSuccessors),
    ).toEqual([]);
  },
);

test(
  "a controlled list that deselects lets an agent ask the app for no tab",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const asked = controlledTabsSuccessors({
      size: 2,
      loop: true,
      follows: true,
      refused: null,
      deselects: true,
      value: 0,
      focused: 0,
      asked: undefined,
    }).find(({ label }) => label === "agent_none");
    expect(asked?.to.asked).toBe(null);
  },
);

test(
  "the step over model takes, from each state it reaches, the step that stepPastDisabled in packages/core gives, for every list of two to four tabs that has an enabled tab, every starting tab, disabled or not, and every move",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(stepOver), stepOver, stepOverSuccessors)).toEqual([]);
  },
);

test(
  "an unhandled step over writes handled false and no destination",
  { tags: ["rule:restated-model-tied"] },
  () => {
    const [next] = stepOverSuccessors({
      size: 3,
      disabled: [],
      vertical: false,
      rightToLeft: false,
      loop: true,
      from: 0,
      key: "ArrowRight",
      stepped: null,
    });
    expect(next?.to.stepped).toEqual({ handled: false });
  },
);

test(
  "the button states model takes, from each state it reaches, the steps that the kernel in packages/core/src/button-states.ts gives",
  { tags: ["rule:restated-model-button-states-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(buttonStates), buttonStates, buttonStatesSuccessors),
    ).toEqual([]);
  },
);

test(
  "TLC passes Accordion and reaches 516 states: for each loop, the start and every open set and focused control that a press of three controls or an agent that sets the open items reaches over the seven disabled sets that leave one enabled, 80 with multiple, 80 with multiple and disableCollapse, 55 with one item open at most and 43 with disableCollapse too",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(accordion)).states.size).toBe(516);
  },
);

test(
  "the accordion model takes, from each state it reaches, the open set that toggled in tests/support/formal-successors.ts restates for a press, the focus step of stepPastDisabled in packages/core/src/roving-step.ts, and the request acceptsTheRequest in packages/core/src/accordion-request.ts lets through for an agent that sets the open items",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(accordion), accordion, accordionSuccessors)).toEqual([]);
  },
);

test(
  "accordionStartOf refuses a setup whose number of items is not the three controls the accordion model has, naming the model",
  { tags: ["rule:restated-model-tied"] },
  () => {
    expect(accordionStartOf(modelledAccordion).size).toBe(3);
    expect(accordionStartOf(keptAccordion).keepsOne).toBe(true);
    for (const items of [
      modelledAccordion.items.slice(0, 2),
      [...modelledAccordion.items, ...modelledAccordion.items.slice(0, 1)],
    ]) {
      expect(() => accordionStartOf({ ...modelledAccordion, items })).toThrow(accordionModel);
    }
  },
);

test(
  "TLC passes Collapse and reaches 60 states: one Collapse that is expanded or not, moves or rests, waits for transitions of this change or an interrupted one, keeps its content or not, and is on the page or gone",
  { tags: ["rule:restated-model-collapse-tied"] },
  async () => {
    expect((await graphOf(collapse)).states.size).toBe(60);
  },
);

test(
  "the collapse model takes, from each state it reaches, the steps that the kernel in packages/core/src/collapse-states.ts gives",
  { tags: ["rule:restated-model-collapse-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(collapse), collapse, collapseSuccessors)).toEqual([]);
  },
);

test(
  "TLC passes ModalStack and reaches 16 states: the stack of three Modals that opens and closes, one for the empty stack, 3 for a stack of one, 6 for two and 6 for three",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(modalStack)).states.size).toBe(16);
  },
);

test(
  "the modal stack model takes, from each state it reaches, the stack and the covered set that the kernel in packages/core/src/modal-stack.ts gives for an open, a close, an Escape and a close of all",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(modalStack), modalStack, modalStackSuccessors)).toEqual(
      [],
    );
  },
);

test(
  "TLC passes Modal and reaches 44 states over the 8 settings of closeOnEscape, closeOnClickOutside and keepMounted: 12 closed, each setting with its content empty and the 4 kept ones holding text too, and 16 open and 16 closing, each setting with its content empty or holding text",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(modal)).states.size).toBe(44);
  },
);

test(
  "the modal model takes, from each state it reaches, the onClose call and the mounted content that the kernel in packages/core/src/modal-states.ts gives for an Escape, a press outside, the Close button, typing, the end of the exit transition and a switch of keepMounted",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(modal), modal, modalSuccessors)).toEqual([]);
  },
);

test(
  "TLC passes TransitionStop and reaches 6 states: a component on the page or gone, keepTransitions on or off, and the page's transitions turned off only for a component that is on the page with keepTransitions off",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(transitionStop)).states.size).toBe(6);
  },
);

test(
  "the transition stop model takes, from each state it reaches, the state that the kernel in packages/core/src/transition-stop.ts gives for a mount, a change, a change on the server, a settle and an unmount",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(transitionStop), transitionStop, transitionStopSuccessors),
    ).toEqual([]);
  },
);

test(
  "TLC passes ValidationTiming and reaches 5835 states: a form validation, a field validation and a submit started up to three times in all, or twice after one spent ticket, with and without a debounce, each result arriving in any order, current or superseded, and each submit's handler settling",
  { tags: ["rule:restated-model-validation-timing-tied"] },
  async () => {
    expect((await graphOf(validationTiming)).states.size).toBe(5835);
  },
);

test(
  "the validation timing model takes, from each state it reaches, the steps that the kernel in packages/form/src/internal-timing.ts gives for a start, a settle, a wait, a fire, a reset, a submit and a settled submit",
  { tags: ["rule:restated-model-validation-timing-tied"] },
  async () => {
    expect(
      disagreementsOf(
        await graphOf(validationTiming),
        validationTiming,
        validationTimingSuccessors,
      ),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the validation timing model when a superseded result writes its errors, and the model disagrees with a kernel that takes a superseded result as current",
  { tags: ["rule:restated-model-validation-timing-tied"] },
  async () => {
    const written =
      "  /\\ shown' = IF IsCurrent(t) THEN [shown EXCEPT ![run.scope] = t] ELSE shown";
    const source = readFileSync(join(repositoryRoot, validationTiming), "utf8");
    expect(source).toContain(written);
    const broken = await runTlc(validationTiming, {
      source: source.replace(written, "  /\\ shown' = [shown EXCEPT ![run.scope] = t]"),
    });
    const takesStale = (vars: Parameters<typeof validationTimingSuccessors>[0]) =>
      validationTimingSuccessors(vars, (timing, event) =>
        event.kind === "settle"
          ? { timing: timingAfter(timing, event).timing, current: true }
          : timingAfter(timing, event),
      );

    expect(broken.rule).toBe("aStaleResultNeverWrites");
    expect(
      disagreementsOf(await graphOf(validationTiming), validationTiming, takesStale),
    ).not.toEqual([]);
  },
);

test("a kernel that ends one tab early and a spec that ignores the wrap each disagree with the model, and stepPastDisabled leaves End to the roving list when the last tab is enabled", async () => {
  const endsEarly = (vars: Parameters<typeof stepOverSuccessors>[0]) =>
    stepOverSuccessors(vars).map(({ label, to }) => {
      const stepped = to.stepped;
      return stringIn(vars.key, "StepOver") === "End" &&
        typeof stepped === "object" &&
        stepped !== null &&
        !Array.isArray(stepped) &&
        typeof stepped.to === "number"
        ? { label, to: { ...to, stepped: { ...stepped, to: stepped.to + 1 } } }
        : { label, to };
    });
  const noWrap = (vars: Parameters<typeof rovingSuccessors>[0]) =>
    rovingSuccessors({ ...vars, loop: false });

  expect(disagreementsOf(await graphOf(stepOver), stepOver, endsEarly)).not.toEqual([]);
  expect(disagreementsOf(await graphOf(rovingList), rovingList, noWrap)).not.toEqual([]);
  expect(
    stepPastDisabled(
      [true, false],
      0,
      "End",
      { vertical: false, rightToLeft: false, loop: false },
      "exceptPlainMoves",
    ),
  ).toEqual({ handled: false });
});

test(
  "TLC passes TabHold and reaches 80 states: three traps, one of them inside another, each on or off, with focus in each, outside them all or on the body, before Tab and after it",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(tabHold)).states.size).toBe(80);
  },
);

test(
  "the tab hold model takes, from each state it reaches, the trap that holdsTab in packages/primitives/src/internal-focus-decisions.ts gives Tab to, or the browser",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(tabHold), tabHold, tabHoldSuccessors)).toEqual([]);
  },
);

test(
  "TLC passes TabStep and reaches 264 states: Tab or Shift+Tab from each stop that takes focus and from each place that is no stop, in 15 lists of up to three stops that take focus or not, each before and after the press",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(tabStep)).states.size).toBe(264);
  },
);

test(
  "the tab step model takes, from each place focus is at, the stop that tabTargets and firstTaking in packages/primitives/src/internal-focus-decisions.ts give focus",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(tabStep), tabStep, tabStepSuccessors)).toEqual([]);
  },
);

test(
  "TLC passes FocusReturn and reaches 32 states: focus on nothing, the body, inside the surface or elsewhere, with a surface given or not and shouldReturnFocus on or off, each before and after the close",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(focusReturn)).states.size).toBe(32);
  },
);

test(
  "the focus return model takes, from each place focus is at the close, the decision that returnsFocus in packages/primitives/src/internal-focus-decisions.ts gives",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(focusReturn), focusReturn, focusReturnSuccessors)).toEqual(
      [],
    );
  },
);

test(
  "TLC passes FocusWithin and reaches 11 states: focus inside the region, on an element outside or on nothing, what the primitive holds, whether it waits to look again, and the callback of the last step",
  { tags: ["rule:restated-model-focus-within-tied"] },
  async () => {
    expect((await graphOf(focusWithin)).states.size).toBe(11);
  },
);

test(
  "TLC passes ClickOutside and reaches 23 states: two pointers whose presses each started inside, outside, outside on an element that left the page since, or not at all, and the handler called by the last step or not",
  { tags: ["rule:restated-model-click-outside-tied"] },
  async () => {
    expect((await graphOf(clickOutside)).states.size).toBe(23);
  },
);

test(
  "TLC passes Headroom and reaches 486 states: a header fixed at 0 or 1 that hides over 0, 2 or 3 steps, five scroll positions, a resize that settles or none, the last direction, the progress and the callbacks the last step ran",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    expect((await graphOf(headroom)).states.size).toBe(486);
  },
);

test(
  "the focus within model takes, from each state it reaches, the value and the callback that insideAfter in packages/primitives/src/internal-focus-within-decisions.ts gives for each move of focus and each look at the page",
  { tags: ["rule:restated-model-focus-within-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(focusWithin), focusWithin, focusWithinSuccessors)).toEqual(
      [],
    );
  },
);

test(
  "the click outside model takes, from each state it reaches, the starts and the calls that startsAfter and startedOutside in packages/primitives/src/internal-press-decisions.ts give for each event of each pointer",
  { tags: ["rule:restated-model-click-outside-tied"] },
  async () => {
    expect(
      disagreementsOf(await graphOf(clickOutside), clickOutside, clickOutsideSuccessors),
    ).toEqual([]);
  },
);

test(
  "the headroom model takes, from each state it reaches, the position, direction, progress and callbacks that the kernel in packages/primitives/src/internal-scroll-decisions.ts gives for a scroll up, down or sideways, a resize and its settle",
  { tags: ["rule:restated-model-tied"] },
  async () => {
    const graph = await graphOf(headroom);
    for (const { initial, vars } of graph.states.values()) {
      if (initial) expect(headroomGoingLive(vars)).toEqual(vars);
    }
    expect(disagreementsOf(graph, headroom, headroomSuccessors)).toEqual([]);
  },
);

test(
  "TLC passes Seam and reaches 864 states: 432 combinations of the ids and clicks of the consumer, the component and the SDK, with the event already prevented or not, each before and after the part is bound",
  { tags: ["rule:restated-model-seam-tied"] },
  async () => {
    expect((await graphOf(seam)).states.size).toBe(864);
  },
);

test(
  "the seam model takes, from each state it reaches, the id, the class and the handlers that the kernel in packages/core/src/seam-states.ts gives when the part is bound",
  { tags: ["rule:restated-model-seam-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(seam), seam, seamSuccessors)).toEqual([]);
  },
);

test(
  "TLC refuses the seam model when the SDK hears an event whose default is already prevented, and the model disagrees with a kernel that lets the SDK hear it",
  { tags: ["rule:restated-model-seam-tied"] },
  async () => {
    const hears = "  /\\ ~(isSdk /\\ prevented)";
    const source = readFileSync(join(repositoryRoot, seam), "utf8");
    expect(source).toContain(hears);
    const broken = await runTlc(seam, {
      source: source.replace(hears, "  /\\ TRUE"),
    });
    const sdkHearsPrevented = (vars: Parameters<typeof seamSuccessors>[0]) =>
      seamSuccessors(vars, (_isSdk, _defaultPrevented, stopped) => !stopped);

    expect(broken.rule).toBe("theSdkNeverHearsAPreventedEvent");
    expect(disagreementsOf(await graphOf(seam), seam, sdkHearsPrevented)).not.toEqual([]);
  },
);

test(
  "TLC passes ColorScheme and reaches 144 states: the provider unread or read, each default, stored scheme, force and system scheme, and NestedScheme reaches 16 nested decisions",
  { tags: ["rule:restated-model-color-scheme-tied"] },
  async () => {
    expect((await graphOf(colorScheme)).states.size).toBe(144);
    expect((await graphOf(nestedScheme)).states.size).toBe(16);
  },
);

test(
  "the colour scheme model takes, from each state it reaches, the scheme that the kernel in packages/core/src/color-scheme-states.ts holds and writes, and the nested model takes the decision that kernel gives",
  { tags: ["rule:restated-model-color-scheme-tied"] },
  async () => {
    expect(disagreementsOf(await graphOf(colorScheme), colorScheme, colorSchemeSuccessors)).toEqual(
      [],
    );
    expect(
      disagreementsOf(await graphOf(nestedScheme), nestedScheme, nestedSchemeSuccessors),
    ).toEqual([]);
  },
);

test(
  "TLC refuses the colour scheme model when a forced provider still stores a control's set, and the nested model when scheme props without a root pass the outer scheme on",
  { tags: ["rule:restated-model-color-scheme-tied"] },
  async () => {
    const accepted = 'Accepted == force = "none"';
    const schemeSource = readFileSync(join(repositoryRoot, colorScheme), "utf8");
    expect(schemeSource).toContain(accepted);
    const brokenScheme = await runTlc(colorScheme, {
      source: schemeSource.replace(accepted, "Accepted == TRUE"),
    });
    const nested = '  ELSE IF givenScheme THEN "throw"';
    const nestedSource = readFileSync(join(repositoryRoot, nestedScheme), "utf8");
    expect(nestedSource).toContain(nested);
    const brokenNested = await runTlc(nestedScheme, {
      source: nestedSource.replace(nested, '  ELSE IF givenScheme THEN "pass"'),
    });

    expect(brokenScheme.rule).toBe("aReadProviderWritesTheComputedScheme");
    expect(brokenNested.rule).toBe("schemePropsWithoutARootThrow");
  },
);

test("TLC passes Combobox and reaches 4884 states: a field or a button over no options or three, each enabled or disabled, with and without an active one and a loop, with the open state, the option its store counts, marks and names, and an update of the index that waits", async () => {
  expect((await graphOf(combobox)).states.size).toBe(4884);
});

test("the Combobox model takes, from each state it reaches, the steps that the kernel in packages/core/src/combobox-states.ts gives for a key, the app and an update of the index", async () => {
  expect(disagreementsOf(await graphOf(combobox), combobox, comboboxSuccessors)).toEqual([]);
});

test("TLC refuses the Combobox model when a disabled option can be selected, and the model disagrees with a kernel that never loops", async () => {
  const marks = "Marks(place) == Wrapped(place) \\in On";
  const source = readFileSync(join(repositoryRoot, combobox), "utf8");
  expect(source).toContain(marks);
  const broken = await runTlc(combobox, {
    source: source.replace(marks, "Marks(place) == Wrapped(place) \\in Listed"),
  });

  expect(broken.rule).toBe("theSelectedOptionIsEnabled");
  expect(
    disagreementsOf(await graphOf(combobox), combobox, (vars) =>
      comboboxSuccessors(vars, {
        nextIndex: (from, options) => nextIndex(from, options, false),
      }),
    ),
  ).not.toEqual([]);
});
