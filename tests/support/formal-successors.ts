import { accordionFocusKeys, focusStep } from "#/packages/core/src/accordion-focus.ts";
import {
  buttonFocusAttributes,
  decideButtonClick,
  isLoaderMounted,
  nextLoadingPhase,
  type ButtonLoadingPhase,
} from "#/packages/core/src/button-states.ts";
import { stepPastDisabled } from "#/packages/core/src/roving-step.ts";
import {
  afterClick,
  afterKey,
  isEnabled,
  keys,
  type RovingList,
  type Selection,
  shiftTabReturnsTo,
  tabLeavesForThePanel,
} from "#/formal/tabs/roving-list.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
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
  const inPanel = vars.inPanel === true;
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

export function stepOverSuccessors(vars: Vars): Successor[] {
  const where = "StepOver";
  if (vars.stepped !== null) return [{ label: "done", to: vars }];
  const size = numberIn(vars.size, where);
  const disabled = numbersIn(vars.disabled, where);
  const stepped = stepPastDisabled(
    Array.from({ length: size }, (_, index) => disabled.includes(index)),
    numberIn(vars.from, where),
    stringIn(vars.key, where),
    {
      vertical: booleanIn(vars.vertical, where),
      rightToLeft: booleanIn(vars.rightToLeft, where),
      loop: booleanIn(vars.loop, where),
    },
  );
  return [{ label: "pressTheKey", to: { ...vars, stepped: { ...stepped } } }];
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
  const now = buttonFocusAttributes({ disabled, dataDisabled, loading });
  const decision = decideButtonClick({ disabled, dataDisabled, loading });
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
        click: decision.callsHandler
          ? "handled"
          : decision.preventsDefault
            ? "prevented"
            : "unprevented",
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
  const loop = booleanIn(vars.loop, where);
  const kind = {
    multiple: booleanIn(vars.multiple, where),
    keepsOne: booleanIn(vars.keepsOne, where),
  };
  const flags = Array.from({ length: size }, (_, index) => disabled.includes(index));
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
      : accordionFocusKeys.map((key) => ({
          label: `press_${key}`,
          to: { ...vars, focused: focusStep(flags, focused, key, loop).to },
        }))),
  ];
}
