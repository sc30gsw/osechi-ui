import {
  groupAfterClose,
  groupAfterOpen,
  groupAfterRest,
  groupAfterWait,
  type TooltipGroupState,
} from "#/packages/core/src/tooltip-group-states.ts";
import {
  restingTooltip,
  type TooltipAsk,
  tooltipAfter,
  tooltipEvents,
  type TooltipSettings,
  type TooltipState,
  type TooltipWait,
} from "#/packages/core/src/tooltip-states.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import {
  booleanIn,
  recordIn,
  stringIn,
  type TlaValue,
  type Vars,
} from "#/scripts/formal/tla-value.ts";

const where = "Tooltip";

const eventSets: Readonly<Record<string, Parameters<typeof tooltipEvents>[0]>> = {
  "hover and focus": {},
  hover: { focus: false },
  focus: { hover: false },
  click: { click: true, hover: true, focus: true },
  none: { hover: false, focus: false },
};

export function eventsNamed(value: TlaValue): Parameters<typeof tooltipEvents>[0] {
  const name = stringIn(value, where);
  const events = eventSets[name];
  if (events === undefined) throw new Error(`${where}: no set of events is called ${name}.`);
  return events;
}

function waitIn(value: TlaValue): TooltipWait {
  const waits = stringIn(value, where);
  return waits === "open" || waits === "close" ? waits : undefined;
}

const waitText = (waits: TooltipWait) => waits ?? "nothing";

export function tooltipSuccessors(vars: Vars, after = tooltipAfter): Successor[] {
  const is = (name: string) => booleanIn(vars[name], where);
  const state: TooltipState = {
    opened: is("opened"),
    waits: waitIn(vars.waits),
    dismissed: is("dismissed"),
  };
  const settings: TooltipSettings = {
    controlled: is("controlled"),
    disabled: is("disabled"),
    ...tooltipEvents(eventsNamed(vars.events)),
    openDelays: is("openDelays"),
    closeDelays: is("closeDelays"),
    closeOnEscape: is("escapeCloses"),
    closeOnClickOutside: is("outsideCloses"),
  };
  const becomes = (label: string, next: TooltipState, changed: Vars = {}): Successor => ({
    label,
    to: { ...vars, ...next, waits: waitText(next.waits), ...changed },
  });
  const asks = (label: string, ask: TooltipAsk, changed?: Vars) =>
    becomes(label, after(ask, state, settings), changed);
  return [
    is("over")
      ? asks("pointerMoves", "pointer-moves")
      : asks("pointerEnters", "pointer-enters", { over: true }),
    is("over")
      ? asks("pointerLeaves", "pointer-leaves", { over: false })
      : asks("pressOutside", "outside-press"),
    is("focused")
      ? asks("focusLeaves", "focus-leaves", { focused: false })
      : asks("focusArrives", "focus-arrives", { focused: true }),
    asks("pressTarget", "press"),
    asks("escape", "escape"),
    ...(state.waits === undefined ? [] : [asks("delayEnds", "delay-ends")]),
    asks("agentOpens", "agent-open"),
    asks("agentCloses", "agent-close"),
    asks("targetGoes", "target-goes", { over: false, focused: false }),
    is("disabled")
      ? becomes("appEnables", state, { disabled: false })
      : becomes("appDisables", restingTooltip, {
          disabled: true,
          ...(is("controlled") ? { opened: state.opened } : {}),
        }),
    ...(is("controlled") ? [becomes("appChanges", { ...state, opened: !state.opened })] : []),
  ];
}

export const groupMembers = ["first", "second", "third"] as const;

const none = "none";

export function tooltipGroupSuccessors(vars: Vars, afterOpen = groupAfterOpen): Successor[] {
  const opened = recordIn(vars.opened, where);
  const waits = recordIn(vars.waits, where);
  const over = stringIn(vars.over, where);
  const current = stringIn(vars.current, where);
  const group = groupMembers
    .filter((member) => waits[member] === "open")
    .reduce<TooltipGroupState<string>>(groupAfterWait, {
      current: current === none ? undefined : current,
      waiting: [],
      warm: booleanIn(vars.warm, where),
    });
  const settings: TooltipSettings = {
    controlled: false,
    disabled: false,
    ...tooltipEvents({}),
    openDelays: booleanIn(vars.openDelays, where) && !group.warm,
    closeDelays: booleanIn(vars.closeDelays, where),
    closeOnEscape: true,
    closeOnClickOutside: true,
  };
  const stateOf = (member: string): TooltipState => ({
    opened: booleanIn(opened[member], where),
    waits: waitIn(waits[member]),
    dismissed: false,
  });
  const asks = (member: string, action: string, ask: TooltipAsk, changed: Vars = {}): Successor => {
    const next = tooltipAfter(ask, stateOf(member), settings);
    const states = new Map([[member, next]]);
    let after = group;
    if (next.opened) {
      const taken = afterOpen(group, member, ask === "delay-ends");
      after = taken.group;
      for (const other of taken.closes) {
        states.set(other, tooltipAfter("group-moves-on", stateOf(other), settings));
      }
    } else if (next.waits === undefined) {
      after = groupAfterClose(group, member);
    }
    const said = <Value extends TlaValue>(of: (state: TooltipState) => Value) =>
      Object.fromEntries([...states].map(([name, state]) => [name, of(state)]));
    return {
      label: `${action}_${member}`,
      to: {
        ...vars,
        opened: { ...opened, ...said((state) => state.opened) },
        waits: { ...waits, ...said((state) => waitText(state.waits)) },
        current: after.current ?? none,
        warm: after.warm,
        ...changed,
      },
    };
  };
  return [
    ...groupMembers.flatMap((member) => [
      ...(over === none ? [asks(member, "pointerEnters", "pointer-enters", { over: member })] : []),
      ...(over === member ? [asks(member, "pointerLeaves", "pointer-leaves", { over: none })] : []),
      asks(member, "focusShows", "focus-arrives"),
      ...(stateOf(member).opened ? [asks(member, "escape", "escape")] : []),
      ...(stateOf(member).waits === undefined ? [] : [asks(member, "delayEnds", "delay-ends")]),
    ]),
    ...(group.warm && group.current === undefined
      ? [{ label: "groupRests", to: { ...vars, warm: groupAfterRest(group).warm } }]
      : []),
  ];
}
