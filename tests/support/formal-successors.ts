import {
  buttonFocusAttributes,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
  type ButtonLoadingPhase,
} from "#/packages/core/src/button-states.ts";
import {
  atRest,
  type CollapseMotion,
  holdsContent,
  isSettledBy,
  motionAfter,
  reportsEnd,
} from "#/packages/core/src/collapse-states.ts";
import {
  claimStep,
  type ClaimChange,
  fieldHolderOf,
  holdsTheField,
  inputLook,
  inputWiring,
  unheldInputWiring,
  wrapperMessage,
} from "#/packages/core/src/input-states.ts";
import { isCovered, stackAfter, topOf } from "#/packages/core/src/modal-stack.ts";
import {
  callsOnClose,
  type ModalCloseReason,
  mountsContent,
} from "#/packages/core/src/modal-states.ts";
import {
  heldColorScheme,
  nestedScheme,
  schemeChangeAccepted,
  writtenColorScheme,
  type HeldColorScheme,
  type WrittenColorScheme,
} from "#/packages/core/src/color-scheme-states.ts";
import {
  classOnThePart,
  hearsHandler,
  idOnThePart,
  idToldTheSdk,
  stopsDispatch,
} from "#/packages/core/src/seam-states.ts";
import { stopAfter, type StopEvent } from "#/packages/core/src/transition-stop.ts";
import { movementKeys, stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/packages/core/src/tabs-request.ts";
import { acceptsTheRequest } from "#/packages/core/src/accordion-request.ts";
import {
  firstTaking,
  type FocusAtClose,
  holdsTab,
  returnsFocus,
  tabTargets,
  takesFirstFocus,
} from "#/packages/primitives/src/internal-focus-decisions.ts";
import {
  type FocusWithinSignal,
  insideAfter,
} from "#/packages/primitives/src/internal-focus-within-decisions.ts";
import {
  type PressSignal,
  type PressStarts,
  startedOutside,
  startsAfter,
} from "#/packages/primitives/src/internal-press-decisions.ts";
import {
  directionOf,
  type Headroom,
  headroomAfterScroll,
  headroomAfterShift,
  headroomAt,
  headroomCalls,
  scrolledTo,
} from "#/packages/primitives/src/internal-scroll-decisions.ts";
import {
  idleTiming,
  type Timing,
  timingAfter,
  type TimingEvent,
} from "#/packages/form/src/internal-timing.ts";
import {
  afterClick,
  afterKey,
  isAcross,
  isEnabled,
  isPress,
  keys,
  type RovingList,
  type Selection,
  shiftTabReturnsTo,
  tabLeavesForThePanel,
} from "#/formal/tabs/roving-list.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { actionLabel } from "#/scripts/formal/state-graph.ts";
import {
  booleanIn,
  indexOrNoneIn,
  numberIn,
  numbersIn,
  stringIn,
  tlaText,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const tabsOf = ({ size }: RovingList) => Array.from({ length: size }, (_, index) => index);

export function rovingSuccessors(vars: Vars): Successor[] {
  const where = "RovingList";
  const disabled = numbersIn(vars.disabled, where);
  const list: RovingList = {
    size: numberIn(vars.size, where),
    disabled: new Set(disabled),
    vertical: booleanIn(vars.vertical, where),
    rightToLeft: booleanIn(vars.rightToLeft, where),
    loop: booleanIn(vars.loop, where),
    selectsOnMove: booleanIn(vars.selectsOnMove, where),
    deselects: booleanIn(vars.deselects, where),
  };
  const before: Selection = {
    selected: indexOrNoneIn(vars.selected, where),
    focused: indexOrNoneIn(vars.focused, where),
  };
  const become = (label: string, next: Selection, last: string): Successor => ({
    label,
    to: { ...vars, selected: next.selected, focused: next.focused, inPanel: false, last },
  });
  const inPanel = booleanIn(vars.inPanel, where);
  return [
    ...tabsOf(list).flatMap((tab) =>
      isEnabled(list, tab) ? [become(`click_${tab}`, afterClick(list, before, tab), "click")] : [],
    ),
    ...tabsOf(list).flatMap((tab): Successor[] =>
      list.disabled.has(tab)
        ? [{ label: `clickDisabled_${tab}`, to: { ...vars, last: "clickDisabled" } }]
        : [],
    ),
    ...(before.focused === null
      ? []
      : keys.map((key) => become(`press_${key}`, afterKey(list, before, key), key))),
    ...(before.focused === null
      ? []
      : [
          {
            label: "pressTab",
            to: { ...vars, focused: null, inPanel: tabLeavesForThePanel(before), last: "Tab" },
          },
        ]),
    ...(inPanel
      ? [
          {
            label: "pressShiftTab",
            to: {
              ...vars,
              focused: shiftTabReturnsTo(list, before),
              inPanel: false,
              last: "Shift+Tab",
            },
          },
        ]
      : []),
  ];
}

export function controlledTabsSuccessors(vars: Vars): Successor[] {
  const where = "ControlledTabs";
  const list: RovingList = {
    size: numberIn(vars.size, where),
    disabled: new Set(),
    vertical: false,
    rightToLeft: false,
    loop: booleanIn(vars.loop, where),
    selectsOnMove: true,
    deselects: booleanIn(vars.deselects, where),
  };
  const value = indexOrNoneIn(vars.value, where);
  const focused = indexOrNoneIn(vars.focused, where);
  const refused = indexOrNoneIn(vars.refused, where);
  const follows = booleanIn(vars.follows, where);
  if (vars.asked !== undefined) {
    const asked = indexOrNoneIn(vars.asked, where);
    const taken = follows ? { value: asked } : { value };
    return [{ label: "appHearsTheRequest", to: { ...vars, ...taken, asked: undefined } }];
  }
  const ask = (request: number | null) =>
    request !== value && reachesTheApp(request, list.deselects) ? request : undefined;
  const press = (tab: number) => (tab === refused ? undefined : ask(tab));
  const clicks = tabsOf(list).map((tab) => ({
    label: `click_${tab}`,
    to: { ...vars, focused: tab, asked: press(tab) },
  }));
  const keySteps = keys.flatMap((key): Successor[] => {
    if (focused === null) return [];
    if (isPress(key)) return [{ label: `press_${key}`, to: { ...vars, asked: press(focused) } }];
    const to = afterKey(list, { selected: value, focused }, key).focused;
    if (to === null || isAcross(list, key)) return [];
    const request = to === focused ? requestOfAKeyThatStays(to, value, key, list.deselects) : to;
    return [{ label: `press_${key}`, to: { ...vars, focused: to, asked: ask(request) } }];
  });
  const selectsNone =
    follows && value !== null
      ? [{ label: "appSelectsNone", to: { ...vars, value: null, focused: null } }]
      : [];
  const agent = [null, ...tabsOf(list)].map((request) => ({
    label: `agent_${request ?? "none"}`,
    to: { ...vars, asked: ask(request) },
  }));
  return [...clicks, ...keySteps, ...selectsNone, ...agent];
}

function movedTo(step: ReturnType<typeof stepPastDisabled>, focused: number): number {
  return step.handled ? step.to : focused;
}

export function stepOverSuccessors(vars: Vars): Successor[] {
  const where = "StepOver";
  if (vars.stepped !== null) return [{ label: "done", to: vars }];
  const size = numberIn(vars.size, where);
  const disabled = numbersIn(vars.disabled, where);
  const from = numberIn(vars.from, where);
  const stepped = stepPastDisabled(
    Array.from({ length: size }, (_, index) => disabled.includes(index)),
    from,
    stringIn(vars.key, where),
    {
      vertical: booleanIn(vars.vertical, where),
      rightToLeft: booleanIn(vars.rightToLeft, where),
      loop: booleanIn(vars.loop, where),
    },
    "exceptPlainMoves",
  );
  return [
    {
      label: "pressTheKey",
      to: { ...vars, stepped: stepped.handled ? { ...stepped } : { handled: false } },
    },
  ];
}

function phaseIn(value: TlaValue, where: string): ButtonLoadingPhase {
  const text = stringIn(value, where);
  if (text === "idle" || text === "entering" || text === "loading" || text === "leaving") {
    return text;
  }
  throw new Error(
    `${where}: the model holds the phase ${JSON.stringify(text)}, which Button has not.`,
  );
}

export function buttonStatesSuccessors(vars: Vars): Successor[] {
  const where = "ButtonStates";
  const disabled = booleanIn(vars.disabled, where);
  const dataDisabled = booleanIn(vars.dataDisabled, where);
  const loading = booleanIn(vars.loading, where);
  const phase = phaseIn(vars.phase, where);
  const focused = booleanIn(vars.focused, where);
  const quiet = { focusFired: false, blurFired: false, click: "none" };
  const withProps = (next: { disabled: boolean; dataDisabled: boolean; loading: boolean }) => ({
    ...next,
    attributes: buttonFocusAttributes(next),
  });
  const nextPhase = (nextPhaseOf: ButtonLoadingPhase) => ({
    phase: nextPhaseOf,
    mounted: isLoaderMounted(nextPhaseOf),
  });
  const interaction = { disabled, dataDisabled, loading };
  const now = buttonFocusAttributes(interaction);
  const decision = decideButtonClick(interaction);
  return [
    ...(disabled || !focused
      ? [
          {
            label: "toggleDisabled",
            to: { ...vars, ...quiet, ...withProps({ disabled: !disabled, dataDisabled, loading }) },
          },
        ]
      : []),
    {
      label: "toggleDataDisabled",
      to: { ...vars, ...quiet, ...withProps({ disabled, dataDisabled: !dataDisabled, loading }) },
    },
    {
      label: "toggleLoading",
      to: {
        ...vars,
        ...quiet,
        ...withProps({ disabled, dataDisabled, loading: !loading }),
        ...nextPhase(nextLoadingPhase(phase, !loading, false)),
      },
    },
    ...(phase === "entering" || phase === "leaving"
      ? [
          {
            label: "transitionEnds",
            to: { ...vars, ...quiet, ...nextPhase(nextLoadingPhase(phase, loading, true)) },
          },
        ]
      : []),
    ...(!now.disabled && !focused
      ? [{ label: "focusButton", to: { ...vars, ...quiet, focused: true, focusFired: true } }]
      : []),
    ...(focused
      ? [{ label: "blurButton", to: { ...vars, ...quiet, focused: false, blurFired: true } }]
      : []),
    {
      label: "clickButton",
      to: {
        ...vars,
        ...quiet,
        click: decision.callsHandler ? "handled" : "prevented",
      },
    },
  ];
}

function toggled(
  open: readonly number[],
  control: number,
  { multiple, keepsOne }: { multiple: boolean; keepsOne: boolean },
): number[] {
  if (open.includes(control)) {
    return !multiple && keepsOne ? [...open] : open.filter((each) => each !== control);
  }
  return multiple ? [...open, control].sort((one, other) => one - other) : [control];
}

export function accordionSuccessors(vars: Vars): Successor[] {
  const where = "Accordion";
  const size = numberIn(vars.size, where);
  const disabled = numbersIn(vars.disabled, where);
  const open = numbersIn(vars.open, where);
  const focused = indexOrNoneIn(vars.focused, where);
  const layout = { vertical: true, rightToLeft: false, loop: booleanIn(vars.loop, where) };
  const kind = {
    multiple: booleanIn(vars.multiple, where),
    keepsOne: booleanIn(vars.keepsOne, where),
  };
  const flags = Array.from({ length: size }, (_, index) => disabled.includes(index));
  const enabled = flags.flatMap((isDisabled, index) => (isDisabled ? [] : [index]));
  const requests = enabled
    .reduce<number[][]>((sets, item) => [...sets, ...sets.map((set) => [...set, item])], [[]])
    .filter((request) => kind.multiple || request.length <= 1);
  return [
    ...flags.flatMap((isDisabled, control) =>
      isDisabled
        ? []
        : [
            {
              label: `pressControl_${control}`,
              to: { ...vars, open: toggled(open, control, kind), focused: control },
            },
          ],
    ),
    ...(focused === null
      ? []
      : movementKeys(layout).map((key) => ({
          label: `press_${key}`,
          to: {
            ...vars,
            focused: movedTo(stepPastDisabled(flags, focused, key, layout, "everyMove"), focused),
          },
        }))),
    ...requests.map((request) => ({
      label: actionLabel("agentSets", request),
      to: {
        ...vars,
        open: acceptsTheRequest(open, request, kind.multiple, kind.keepsOne) ? request : open,
      },
    })),
  ];
}

const mountableInputs = [1, 2] as const;

type InputProps = {
  marked: boolean;
  required: boolean;
  withAsterisk: "unset" | "shown" | "hidden";
  withAria: boolean;
  labelIsDiv: boolean;
  error: boolean;
  success: boolean;
  invalid: boolean;
};

function asteriskIn(value: TlaValue, where: string): InputProps["withAsterisk"] {
  const text = stringIn(value, where);
  if (text === "unset" || text === "shown" || text === "hidden") return text;
  throw new Error(`${where}: the model holds withAsterisk ${JSON.stringify(text)}.`);
}

function inputPage(alive: readonly number[], label: number, props: InputProps): Vars {
  const text = (shown: boolean) => (shown ? "message" : undefined);
  const wired = inputWiring({
    required: props.required,
    marked: props.marked,
    withAsterisk: props.withAsterisk === "unset" ? undefined : props.withAsterisk === "shown",
    withAria: props.withAria,
    labelIsDiv: props.labelIsDiv,
    message: wrapperMessage({ error: text(props.error), success: text(props.success) }),
    shown: { label: true, description: true },
  });
  const unheld = unheldInputWiring({ required: props.required, withAria: props.withAria });
  const look = inputLook({
    error: props.invalid,
    success: false,
    withErrorStyles: true,
    withSuccessStyles: true,
  });
  const attributes = (wiring: typeof wired, id: boolean) => ({
    id,
    required: wiring.required,
    ariaRequired: wiring.ariaRequired,
    labelledBy: wiring.labelledBy,
    describedBy: [...wiring.describedBy],
    look,
  });
  return {
    ...props,
    alive: [...alive],
    label,
    asterisk: wired.asterisk,
    inputs: mountableInputs.map((input) =>
      !alive.includes(input)
        ? "unmounted"
        : holdsTheField(alive, input)
          ? attributes(wired, true)
          : attributes(unheld, false),
    ),
  };
}

export function inputStatesSuccessors(vars: Vars): Successor[] {
  const where = "InputStates";
  const alive = numbersIn(vars.alive, where);
  const props: InputProps = {
    marked: booleanIn(vars.marked, where),
    required: booleanIn(vars.required, where),
    withAsterisk: asteriskIn(vars.withAsterisk, where),
    withAria: booleanIn(vars.withAria, where),
    labelIsDiv: booleanIn(vars.labelIsDiv, where),
    error: booleanIn(vars.error, where),
    success: booleanIn(vars.success, where),
    invalid: booleanIn(vars.invalid, where),
  };
  const label = numberIn(vars.label, where);
  const claimed = (label: string, change: ClaimChange<number>): Successor => {
    const step = claimStep(alive, change);
    const holder = step.holderChanged ? (fieldHolderOf(step.alive) ?? 0) : vars.label;
    return { label, to: inputPage(step.alive, numberIn(holder, where), props) };
  };
  const toggled = (
    action: string,
    name: "required" | "error" | "success" | "invalid",
  ): Successor => ({
    label: action,
    to: inputPage(alive, label, { ...props, [name]: !props[name] }),
  });
  const nextAsterisk = { unset: "shown", shown: "hidden", hidden: "unset" } as const;
  return [
    ...mountableInputs.map((input) =>
      alive.includes(input)
        ? claimed(`unmount_${input}`, { leaves: input })
        : claimed(`mount_${input}`, { joins: input }),
    ),
    toggled("toggleRequired", "required"),
    {
      label: "nextAsterisk",
      to: inputPage(alive, label, { ...props, withAsterisk: nextAsterisk[props.withAsterisk] }),
    },
    toggled("toggleError", "error"),
    toggled("toggleSuccess", "success"),
    toggled("toggleInvalid", "invalid"),
  ];
}

const stackedModals = [0, 1, 2] as const;

export function modalStackSuccessors(vars: Vars): Successor[] {
  const stack = numbersIn(vars.stack, "ModalStack").map(String);
  const become = (label: string, next: readonly string[]): Successor => ({
    label,
    to: {
      ...vars,
      stack: next.map(Number),
      covered: next
        .filter((id) => isCovered(next, id))
        .map(Number)
        .sort((one, other) => one - other),
    },
  });
  const top = topOf(stack);
  return [
    ...stackedModals.flatMap((modal) => [
      become(`open_${modal}`, stackAfter(stack, { opens: String(modal) })),
      become(`close_${modal}`, stackAfter(stack, { closes: String(modal) })),
    ]),
    ...(top === undefined ? [] : [become("escape", stackAfter(stack, { closes: top }))]),
    become("closeAll", stackAfter(stack, { closesAll: true })),
  ];
}

export function modalSuccessors(vars: Vars): Successor[] {
  const where = "Modal";
  const dialog = stringIn(vars.dialog, where);
  const escapeCloses = booleanIn(vars.escapeCloses, where);
  const outsideCloses = booleanIn(vars.outsideCloses, where);
  const keepMounted = booleanIn(vars.keepMounted, where);
  const typed = booleanIn(vars.typed, where);
  const asked = (label: string, reason: ModalCloseReason): Successor => ({
    label,
    to: callsOnClose(reason, escapeCloses) ? { ...vars, opened: false, dialog: "closing" } : vars,
  });
  if (dialog === "open") {
    return [
      asked("escape", "escape-key"),
      outsideCloses ? asked("pressOutside", "outside-press") : { label: "pressOutside", to: vars },
      asked("closeButton", "close-press"),
      { label: "pressInside", to: vars },
      { label: "dragOut", to: vars },
      { label: "typeText", to: { ...vars, typed: mountsContent(keepMounted, true) } },
    ];
  }
  if (dialog === "closing") {
    return [
      {
        label: "exitEnds",
        to: { ...vars, dialog: "closed", typed: typed && mountsContent(keepMounted, false) },
      },
    ];
  }
  return [
    { label: "open", to: { ...vars, opened: true, dialog: "open" } },
    { label: "toggleEscape", to: { ...vars, escapeCloses: !escapeCloses } },
    { label: "toggleOutside", to: { ...vars, outsideCloses: !outsideCloses } },
    {
      label: "toggleKeep",
      to: {
        ...vars,
        keepMounted: !keepMounted,
        typed: typed && mountsContent(!keepMounted, false),
      },
    },
  ];
}

const stopEvents = [
  "mount",
  "change",
  "serverChange",
  "settle",
  "unmount",
] as const satisfies readonly StopEvent[];

export function transitionStopSuccessors(vars: Vars): Successor[] {
  const where = "TransitionStop";
  const stop = {
    alive: booleanIn(vars.alive, where),
    keeps: booleanIn(vars.keeps, where),
    stopped: booleanIn(vars.stopped, where),
  };
  return [
    ...stopEvents.flatMap((event) => {
      const next = stopAfter(stop, event);
      const taken =
        (event === "mount" && !stop.alive) ||
        event === "change" ||
        event === "serverChange" ||
        (event === "settle" && stop.stopped) ||
        (event === "unmount" && stop.alive);
      return taken ? [{ label: event, to: { ...vars, ...next } }] : [];
    }),
    { label: "toggleKeep", to: { ...vars, keeps: !stop.keeps } },
  ];
}

const timingPath = "a";
const timingTickets = [1, 2, 3] as const;

type TimingRun = { scope: string; submit: boolean; valid: boolean; phase: string };

const doneRun: TimingRun = { scope: "none", submit: false, valid: false, phase: "done" };

function timingRunsIn(value: TlaValue, where: string): TimingRun[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of runs.`);
  return value.map((run) => {
    if (typeof run !== "object" || run === null || Array.isArray(run)) {
      throw new Error(`${where}: the model holds a run that is no record.`);
    }
    return {
      scope: stringIn(run.scope, where),
      submit: booleanIn(run.submit, where),
      valid: booleanIn(run.valid, where),
      phase: stringIn(run.phase, where),
    };
  });
}

function answersIn(value: TlaValue, where: string): number[] {
  if (!Array.isArray(value)) throw new Error(`${where}: the model holds no list of answers.`);
  return value.map((answer) => numberIn(answer, where));
}

function timingIn(vars: Vars, where: string): Timing {
  const field = numberIn(vars.field, where);
  return {
    ...idleTiming(),
    issued: numberIn(vars.issued, where),
    form: numberIn(vars.form, where),
    fields: field === 0 ? new Map() : new Map([[timingPath, field]]),
    waiting: booleanIn(vars.waiting, where) ? new Set([timingPath]) : new Set(),
    submits: numberIn(vars.submits, where),
    submitting: booleanIn(vars.submitting, where),
  };
}

function timingVars(timing: Timing): Vars {
  return {
    issued: timing.issued,
    form: timing.form,
    field: timing.fields.get(timingPath) ?? 0,
    waiting: timing.waiting.has(timingPath),
    submits: timing.submits,
    submitting: timing.submitting,
  };
}

function timingThrough(
  timing: Timing,
  events: readonly TimingEvent[],
  step: typeof timingAfter,
): Timing {
  return events.reduce((current, event) => step(current, event).timing, timing);
}

function superseded(runs: readonly TimingRun[], scopes: readonly string[]): TimingRun[] {
  return runs.map((run) =>
    run.phase === "current" && scopes.includes(run.scope)
      ? { ...run, submit: false, valid: false, phase: "stale" }
      : run,
  );
}

function dropped(runs: readonly TimingRun[]): TimingRun[] {
  return superseded(runs, ["form", "field"]).map((run) =>
    run.submit ? { ...run, submit: false, valid: false } : run,
  );
}

function begun(runs: readonly TimingRun[], ticket: number, run: TimingRun): TimingRun[] {
  return superseded(runs, [run.scope]).with(ticket - 1, run);
}

export function validationTimingSuccessors(vars: Vars, step = timingAfter): Successor[] {
  const where = "ValidationTiming";
  const timing = timingIn(vars, where);
  const runs = timingRunsIn(vars.runs, where);
  const shown = vars.shown;
  const shownWith = (scope: string, at: number): TlaValue =>
    typeof shown === "object" && shown !== null && !Array.isArray(shown)
      ? { ...shown, [scope]: at }
      : shown;
  const fieldCleared = { shown: shownWith("field", 0) };
  const answers = answersIn(vars.answers, where);
  const given = answersIn(vars.given, where);
  const newest = numberIn(vars.newest, where);
  const waitForTheNewest = answers.map((answer) =>
    timing.form !== 0 && answer === timing.form ? timing.issued + 1 : answer,
  );
  const submitWaits = timing.form !== 0 && runs[timing.form - 1]?.submit === true;
  const room = timing.issued < timingTickets.length;
  const ticket = timing.issued + 1;
  const after = (events: readonly TimingEvent[], rest: Vars): Vars => ({
    ...vars,
    ...timingVars(timingThrough(timing, events, step)),
    ...rest,
  });
  const submitEvents: TimingEvent[] = submitWaits
    ? [{ kind: "submit" }, { kind: "submitted" }, { kind: "start" }]
    : [{ kind: "submit" }, { kind: "start" }];
  const fieldStart = (rest: Vars = {}): Vars =>
    after([{ kind: "start", path: timingPath }], {
      ...rest,
      runs: begun(runs, ticket, { scope: "field", submit: false, valid: false, phase: "current" }),
    });
  const change = (): Vars[] => {
    if (booleanIn(vars.debounce, where)) {
      const wait: TimingEvent = { kind: "wait", path: timingPath };
      return [after([wait], { ...fieldCleared, runs: superseded(runs, ["field"]) })];
    }
    return room ? [fieldStart(fieldCleared)] : [];
  };
  const fired = step(timing, { kind: "fire", path: timingPath });
  const arrivals = timingTickets.flatMap((at): Successor[] => {
    const run = runs[at - 1];
    if (run === undefined || (run.phase !== "current" && run.phase !== "stale")) return [];
    const path = run.scope === "form" ? undefined : timingPath;
    const settled = step(timing, { kind: "settle", path, ticket: at });
    const succeeds = run.submit && settled.current && run.valid;
    const next =
      run.submit && !succeeds ? step(settled.timing, { kind: "submitted" }).timing : settled.timing;
    const newerRuns = timing.form !== 0 && timing.form !== at;
    return [
      {
        label: `arrive_${at}`,
        to: {
          ...vars,
          ...timingVars(next),
          shown: settled.current ? shownWith(run.scope, at) : shown,
          answers: answers.map((answer) => {
            if (answer !== at) return answer;
            return newerRuns ? timing.form : 0;
          }),
          given: given.map((from, asker) =>
            answers[asker] !== at || newerRuns ? from : newest || at,
          ),
          runs: runs.with(at - 1, succeeds ? { ...run, phase: "handling" } : doneRun),
        },
      },
    ];
  });
  const handlings = timingTickets.flatMap((at): Successor[] =>
    runs[at - 1]?.phase === "handling"
      ? [
          {
            label: `handled_${at}`,
            to: after(runs[at - 1]?.submit ? [{ kind: "submitted" }] : [], {
              runs: runs.with(at - 1, doneRun),
            }),
          },
        ]
      : [],
  );
  return [
    ...(room
      ? [
          ...(submitWaits ? [true, false] : [false]).map((valid) => ({
            label: "validate",
            to: after([{ kind: "start" }], {
              answers: waitForTheNewest.with(ticket - 1, ticket),
              newest: ticket,
              runs: begun(runs, ticket, {
                scope: "form",
                submit: submitWaits,
                valid,
                phase: "current",
              }),
            }),
          })),
          { label: "validateField", to: fieldStart() },
          ...[true, false].map((valid) => ({
            label: "submit",
            to: after(submitEvents, {
              answers: waitForTheNewest,
              newest: ticket,
              runs: begun(runs, ticket, { scope: "form", submit: true, valid, phase: "current" }),
            }),
          })),
        ]
      : []),
    ...change().map((to) => ({ label: "edit", to })),
    ...change().map((to) => ({ label: "blur", to })),
    ...(fired.current && room
      ? [
          {
            label: "fire",
            to: {
              ...vars,
              ...timingVars(
                timingThrough(fired.timing, [{ kind: "start", path: timingPath }], step),
              ),
              ...fieldCleared,
              runs: begun(runs, ticket, {
                scope: "field",
                submit: false,
                valid: false,
                phase: "current",
              }),
            },
          },
        ]
      : []),
    ...arrivals,
    ...handlings,
    {
      label: "reset",
      to: after([{ kind: "reset" }], {
        runs: dropped(runs),
        newest: 0,
        shown: { form: 0, field: 0 },
      }),
    },
  ];
}

const focusTraps = ["outer", "inner", "beside"] as const;
const trapsAroundPlace: Readonly<Record<string, readonly string[]>> = {
  outer: ["outer"],
  inner: ["outer", "inner"],
  beside: ["beside"],
  outside: [],
  body: [],
};

const focusMovesAtTurnOn = [
  ["outer", "inner"],
  ["outer", "outside"],
  ["inner", "outer"],
] as const;

export function tabHoldSuccessors(vars: Vars): Successor[] {
  const where = "TabHold";
  const focus = stringIn(vars.focus, where);
  if (!Array.isArray(vars.on)) throw new Error(`${where}: ${tlaText(vars.on)} is no set of traps.`);
  const on = vars.on.map((trap) => stringIn(trap, where));
  const around = (trapsAroundPlace[focus] ?? []).filter((trap) => on.includes(trap));
  const holder = focusTraps.find((trap) => holdsTab(trap, around)) ?? "browser";
  const turnedOn = (trap: string, place: string) => ({
    on: focusTraps.filter((each) => each === trap || on.includes(each)),
    focus: takesFirstFocus(focus, place, (at) => trapsAroundPlace[at].includes(trap))
      ? trap
      : place,
    tabHeldBy: "none",
  });
  return [
    ...focusTraps.map((trap) =>
      on.includes(trap)
        ? {
            label: `turnOff_${trap}`,
            to: { ...vars, on: on.filter((each) => each !== trap), tabHeldBy: "none" },
          }
        : {
            label: `turnOn_${trap}`,
            to: turnedOn(trap, focus),
          },
    ),
    ...focusMovesAtTurnOn
      .filter(([trap, place]) => !on.includes(trap) && place !== focus)
      .map(([trap, place]) => ({ label: `turnOn_${trap}_${place}`, to: turnedOn(trap, place) })),
    ...Object.keys(trapsAroundPlace)
      .filter((place) => place !== focus)
      .map((place) => ({
        label: place === "body" ? "focusedElementGoes" : `moveTo_${place}`,
        to: { ...vars, focus: place, tabHeldBy: "none" },
      })),
    ...(vars.tabHeldBy === "none"
      ? [{ label: "pressTab", to: { ...vars, tabHeldBy: holder } }]
      : []),
  ];
}

export function tabStepSuccessors(vars: Vars): Successor[] {
  const where = "TabStep";
  if (booleanIn(vars.pressed, where)) return [];
  if (!Array.isArray(vars.stops))
    throw new Error(`${where}: ${tlaText(vars.stops)} is no list of stops.`);
  const stops = vars.stops.map((stop) => booleanIn(stop, where));
  const from = numberIn(vars.from, where);
  const backwards = booleanIn(vars.backwards, where);
  const place = booleanIn(vars.atStop, where) ? from : from + 0.5;
  const inOrder = stops.map((_, index) => index + 1);
  const target = firstTaking(
    tabTargets(backwards ? inOrder.toReversed() : inOrder, place, (stop) =>
      backwards ? stop < place : stop > place,
    ),
    (stop) => stops[stop - 1],
  );
  return [{ label: "press", to: { ...vars, at: target ?? 0, pressed: true } }];
}

const focusPlaces = ["nothing", "body", "insideTheSurface", "elsewhere"] as const;

export function focusReturnSuccessors(vars: Vars): Successor[] {
  const where = "FocusReturn";
  if (booleanIn(vars.closed, where)) return [];
  const focus = stringIn(vars.focus, where);
  const insideNamed = booleanIn(vars.surfaceGiven, where) ? "inside" : "elsewhere";
  const place = focusPlaces.find((each) => each === focus);
  if (place === undefined) throw new Error(`${where}: ${focus} is no place focus can be.`);
  const at: FocusAtClose = place === "insideTheSurface" ? insideNamed : place;
  const shouldReturnFocus = booleanIn(vars.shouldReturnFocus, where);
  return [
    {
      label: "close",
      to: { ...vars, closed: true, returned: returnsFocus(at, () => shouldReturnFocus) },
    },
  ];
}

export function focusWithinSuccessors(vars: Vars): Successor[] {
  const where = "FocusWithin";
  const focus = stringIn(vars.focus, where);
  const inside = booleanIn(vars.inside, where);
  const waiting = booleanIn(vars.waiting, where);
  const step = (
    label: string,
    signal: FocusWithinSignal | undefined,
    after: { focus: string; waiting: boolean },
  ): Successor => {
    const now = signal === undefined ? inside : insideAfter(inside, signal);
    const change = now ? "onFocus" : "onBlur";
    return { label, to: { ...after, inside: now, called: now === inside ? "none" : change } };
  };
  const settled = waiting
    ? [
        step("settle", focus === "inside" ? "foundInside" : "foundOutside", {
          focus,
          waiting: false,
        }),
      ]
    : [];
  if (focus === "inside") {
    return [
      step("moveInside", "entered", { focus, waiting }),
      step("leaveForAnElement", "leftForAnElement", { focus: "outside", waiting }),
      step("leaveForNothing", undefined, { focus: "nothing", waiting: true }),
      step("removedWithNoEvent", undefined, { focus: "nothing", waiting: true }),
      ...settled,
    ];
  }
  return [
    step("enter", "entered", { focus: "inside", waiting }),
    ...(focus === "nothing"
      ? [step("moveElsewhere", undefined, { focus: "outside", waiting })]
      : []),
    ...settled,
  ];
}

const pressTargets = { inside: "stays", outside: "stays", left: "gone" } as const;
const pressPointers = ["first", "second"] as const;

type PressTarget = (typeof pressTargets)[keyof typeof pressTargets];

export function clickOutsideSuccessors(vars: Vars): Successor[] {
  const where = "ClickOutside";
  const held = vars.start;
  if (typeof held !== "object" || held === null || Array.isArray(held)) {
    throw new Error(`${where}: the model holds ${tlaText(held)}, not a start for each pointer.`);
  }
  const starts: PressStarts<PressTarget> = new Map(
    pressPointers.flatMap((name, pointer) => {
      const start = stringIn(held[name], where);
      if (start === "none") return [];
      if (start !== "inside" && start !== "outside" && start !== "left") {
        throw new Error(`${where}: ${start} is no way a press starts.`);
      }
      return [[pointer, { target: pressTargets[start], outside: start !== "inside" }] as const];
    }),
  );
  const isOnPage = (target: PressTarget) => target === "stays";
  const shown = (after: PressStarts<PressTarget>, called: boolean) => ({
    called,
    start: Object.fromEntries(
      pressPointers.map((name, pointer) => {
        const start = after.get(pointer);
        if (start === undefined) return [name, "none"];
        if (!start.outside) return [name, "inside"];
        return [name, isOnPage(start.target) ? "outside" : "left"];
      }),
    ),
  });
  return pressPointers.flatMap((name, pointer) => {
    const signalled = (...signals: PressSignal<PressTarget>[]) =>
      signals.reduce<PressStarts<PressTarget>>(startsAfter, starts);
    const down = (outside: boolean): PressSignal<PressTarget> => ({
      type: "down",
      pointer,
      start: { target: "stays", outside },
    });
    const ended = signalled({ type: "end", pointer });
    const start = starts.get(pointer);
    return [
      { label: `downInside_${name}`, to: shown(signalled(down(false)), false) },
      {
        label: `downHidden_${name}`,
        to: shown(signalled(down(true), { type: "downInside", pointer }), false),
      },
      { label: `downOutside_${name}`, to: shown(signalled(down(true)), false) },
      ...(start?.outside && isOnPage(start.target)
        ? [
            {
              label: `targetLeaves_${name}`,
              to: shown(new Map(starts).set(pointer, { ...start, target: "gone" }), false),
            },
          ]
        : []),
      { label: `upInside_${name}`, to: shown(ended, false) },
      { label: `upOutside_${name}`, to: shown(ended, startedOutside(start, isOnPage)) },
      { label: `upStopped_${name}`, to: shown(ended, false) },
      { label: `cancel_${name}`, to: shown(ended, false) },
    ];
  });
}

const headroomPositions = [0, 1, 2, 3, 4] as const;

function headroomPlaceOf(vars: Vars) {
  const where = "Headroom";
  const setup = {
    fixedAt: numberIn(vars.fixedAt, where),
    distance: numberIn(vars.distance, where),
  };
  return { where, y: numberIn(vars.y, where), setup, full: Math.max(setup.distance, 1) };
}

function headerVars(after: Headroom, before: Headroom | undefined, full: number): Vars {
  return {
    progress: Math.round(after.progress * full),
    fixed: after.fixed,
    pinned: after.pinnedByDirection,
    called: [...headroomCalls(after, before)],
  };
}

export function headroomGoingLive(vars: Vars): Vars {
  const { y, setup, full } = headroomPlaceOf(vars);
  return { ...vars, ...headerVars(headroomAt(y, setup), undefined, full) };
}

export function headroomSuccessors(vars: Vars): Successor[] {
  const { where, y, setup, full } = headroomPlaceOf(vars);
  const settling = booleanIn(vars.settling, where);
  const direction = stringIn(vars.direction, where);
  const before: Headroom = {
    progress: numberIn(vars.progress, where) / full,
    fixed: booleanIn(vars.fixed, where),
    pinnedByDirection: booleanIn(vars.pinned, where),
  };
  const silent = { ...vars, called: [] };
  const scrolls = headroomPositions.map((to) => {
    const header = scrolledTo({ y, state: before, settling }, to, {
      step: (state, move) => headroomAfterScroll(state, move, setup),
      shift: (state, at) => headroomAfterShift(state, at, setup),
    });
    const turned = scrolledTo({ y, state: direction, settling }, to, {
      step: (_state, move) => directionOf(move),
      shift: (state) => state,
    });
    return {
      label: to === y ? "scrollSideways" : "scroll",
      to: {
        ...vars,
        y: header.y,
        direction: turned.state,
        ...headerVars(header.state, before, full),
      },
    };
  });
  return [
    ...scrolls,
    { label: "resize", to: { ...silent, settling: true } },
    ...(settling ? [{ label: "settle", to: { ...silent, settling: false } }] : []),
  ];
}

const seamPlaces = ["consumer", "component", "sdk"] as const;

function seamId(value: string): string | undefined {
  return value === "none" ? undefined : value;
}

function seamShown(value: unknown): string {
  if (value === undefined) return "none";
  if (typeof value === "string") return value;
  throw new Error(`a seam id or class is not a string: ${typeof value}`);
}

function seamClick(vars: Vars, place: (typeof seamPlaces)[number], where: string): string {
  if (place === "consumer") return stringIn(vars.styledClick, where);
  if (place === "component") return stringIn(vars.componentClick, where);
  return stringIn(vars.sdkClick, where);
}

function seamRan(vars: Vars, where: string, hears: typeof hearsHandler): string[] {
  const heard: string[] = [];
  let prevented = booleanIn(vars.alreadyPrevented, where);
  let stopped = false;
  for (const place of seamPlaces) {
    if (!hears(place === "sdk", prevented, stopped)) continue;
    const click = seamClick(vars, place, where);
    if (click === "none") continue;
    heard.push(place);
    const after = click === "prevent";
    stopped = stopsDispatch(prevented, after);
    if (after) prevented = true;
  }
  return heard;
}

export function seamSuccessors(vars: Vars, hears: typeof hearsHandler = hearsHandler): Successor[] {
  const where = "Seam";
  if (booleanIn(vars.decided, where)) return [];
  const styled = seamId(stringIn(vars.styledId, where));
  const component = seamId(stringIn(vars.componentId, where));
  const sdk = seamId(stringIn(vars.sdkId, where));
  return [
    {
      label: "bind",
      to: {
        ...vars,
        decided: true,
        toldId: seamShown(idToldTheSdk(styled, component)),
        partId: seamShown(idOnThePart(styled, component, sdk)),
        class: seamShown(classOnThePart("ours")),
        ran: seamRan(vars, where, hears),
      },
    },
  ];
}

function schemeOrNone(value: string): HeldColorScheme | undefined {
  if (value === "none") return undefined;
  if (value === "light" || value === "dark" || value === "auto") return value;
  throw new Error(`${value} is no colour scheme.`);
}

function forceOrNone(value: string): WrittenColorScheme | undefined {
  if (value === "none") return undefined;
  if (value === "light" || value === "dark") return value;
  throw new Error(`${value} is no forced colour scheme.`);
}

function shownScheme(
  force: WrittenColorScheme | undefined,
  stored: HeldColorScheme | undefined,
  fallback: HeldColorScheme,
  prefersDark: boolean,
): WrittenColorScheme {
  return writtenColorScheme(heldColorScheme(force, stored, fallback), prefersDark);
}

export function colorSchemeSuccessors(vars: Vars): Successor[] {
  const where = "ColorScheme";
  const fallback = schemeOrNone(stringIn(vars.default, where));
  if (fallback === undefined) throw new Error(`${where}: the default scheme is none.`);
  const stored = schemeOrNone(stringIn(vars.stored, where));
  const force = forceOrNone(stringIn(vars.force, where));
  const prefersDark = booleanIn(vars.prefersDark, where);
  const read = booleanIn(vars.read, where);
  const shown = shownScheme(force, stored, fallback, prefersDark);
  const heldForToggle = shownScheme(force, read ? stored : undefined, fallback, prefersDark);
  const writeIfRead = (
    nextForce: WrittenColorScheme | undefined,
    nextStored: HeldColorScheme | undefined,
    nextPrefers: boolean,
  ) => (read ? shownScheme(nextForce, nextStored, fallback, nextPrefers) : "none");
  const accepted = schemeChangeAccepted(force);
  const after = (label: string, changes: Vars): Successor => ({
    label,
    to: { ...vars, ...changes },
  });
  return [
    ...(read
      ? [after("write", { written: shown })]
      : [after("readManager", { read: true, written: shown })]),
    ...(accepted
      ? [
          after("setLight", { stored: "light", written: writeIfRead(force, "light", prefersDark) }),
          after("setDark", { stored: "dark", written: writeIfRead(force, "dark", prefersDark) }),
          after("setAuto", { stored: "auto", written: writeIfRead(force, "auto", prefersDark) }),
          after("toggle", {
            stored: heldForToggle === "light" ? "dark" : "light",
            written: writeIfRead(force, heldForToggle === "light" ? "dark" : "light", prefersDark),
          }),
          after("clear", { stored: fallback, written: writeIfRead(force, fallback, prefersDark) }),
        ]
      : []),
    after("flip", {
      prefersDark: !prefersDark,
      written: writeIfRead(force, stored, !prefersDark),
    }),
    after("forceLight", { force: "light", written: writeIfRead("light", stored, prefersDark) }),
    after("forceDark", { force: "dark", written: writeIfRead("dark", stored, prefersDark) }),
    after("lift", { force: "none", written: writeIfRead(undefined, stored, prefersDark) }),
  ];
}

export function nestedSchemeSuccessors(vars: Vars): Successor[] {
  const where = "NestedScheme";
  if (booleanIn(vars.decided, where)) return [];
  return [
    {
      label: "decide",
      to: {
        ...vars,
        decided: true,
        decision: nestedScheme(
          booleanIn(vars.inside, where),
          booleanIn(vars.hasRoot, where),
          booleanIn(vars.givenScheme, where),
        ),
      },
    },
  ];
}

export function collapseSuccessors(vars: Vars): Successor[] {
  const where = "Collapse";
  const now: CollapseMotion = {
    expanded: booleanIn(vars.expanded, where),
    moving: booleanIn(vars.moving, where),
  };
  const interrupted: CollapseMotion = { ...now };
  const shown = booleanIn(vars.shown, where);
  const kept = booleanIn(vars.kept, where);
  const onPage = booleanIn(vars.onPage, where);
  const heard = stringIn(vars.heard, where);
  const waits = Array.isArray(vars.waits) ? vars.waits.map((wait) => stringIn(wait, where)) : [];
  const waitsWith = (wait: string) => [...new Set([...waits, wait])].toSorted();
  const waitsWithout = (wait: string) => waits.filter((other) => other !== wait);
  const ended = (change: CollapseMotion) => {
    const reports = reportsEnd(now, change, !onPage);
    const { moving } = reports ? atRest(now) : now;
    return { moving, heard: reports ? "end" : heard };
  };
  const steps: Successor[] = [];
  if (onPage) {
    const next = motionAfter(now, !now.expanded);
    steps.push(
      {
        label: "change",
        to: {
          ...vars,
          ...next,
          shown: true,
          waits: waits.length === 0 ? [] : ["stale"],
          content: holdsContent(kept, next.expanded, true),
          heard: next.moving ? "start" : heard,
        },
      },
      {
        label: "switchKeep",
        to: { ...vars, kept: !kept, content: holdsContent(!kept, now.expanded, shown) },
      },
      { label: "remove", to: { ...vars, onPage: false } },
    );
    if (isSettledBy(now, now.expanded) && !waits.includes("current")) {
      steps.push({
        label: "settle",
        to: {
          ...vars,
          shown: now.expanded,
          waits: waitsWith("current"),
          content: holdsContent(kept, now.expanded, now.expanded),
        },
      });
    }
  }
  if (waits.includes("current")) {
    steps.push({
      label: "finish",
      to: { ...vars, ...ended(now), waits: waitsWithout("current") },
    });
  }
  if (waits.includes("stale")) {
    steps.push({
      label: "finishStale",
      to: { ...vars, ...ended(interrupted), waits: waitsWithout("stale") },
    });
  }
  if (!onPage && waits.length === 0) {
    const mounted = motionAfter(undefined, now.expanded);
    steps.push({
      label: "mount",
      to: {
        ...vars,
        ...mounted,
        shown: mounted.expanded,
        content: holdsContent(kept, mounted.expanded, mounted.expanded),
        onPage: true,
        heard: "nothing",
      },
    });
  }
  return steps;
}
