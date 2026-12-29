import {
  buttonFocusAttributes,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
  type ButtonLoadingPhase,
} from "#/packages/core/src/button-states.ts";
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
import {
  callsOnClose,
  type ModalCloseReason,
  mountsContent,
} from "#/packages/core/src/modal-states.ts";
import {
  heldColorScheme,
  schemeChangeAccepted,
  writtenColorScheme,
  type HeldColorScheme,
  type WrittenColorScheme,
} from "#/packages/core/src/color-scheme-states.ts";
import { movementKeys, stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import { reachesTheApp, requestOfAKeyThatStays } from "#/packages/core/src/tabs-request.ts";
import { acceptsTheRequest } from "#/packages/core/src/accordion-request.ts";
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
