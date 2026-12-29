export type TooltipAsk =
  | "pointer-enters"
  | "pointer-moves"
  | "pointer-leaves"
  | "focus-arrives"
  | "focus-leaves"
  | "press"
  | "outside-press"
  | "escape"
  | "delay-ends"
  | "agent-open"
  | "agent-close"
  | "target-goes"
  | "group-moves-on";

export type TooltipWait = "open" | "close" | undefined;

export type TooltipState = {
  readonly opened: boolean;
  readonly waits: TooltipWait;
  readonly dismissed: boolean;
};

export type TooltipSettings = {
  readonly controlled: boolean;
  readonly disabled: boolean;
  readonly opensOnHover: boolean;
  readonly opensOnFocus: boolean;
  readonly opensOnPress: boolean;
  readonly openDelays: boolean;
  readonly closeDelays: boolean;
  readonly closeOnEscape: boolean;
  readonly closeOnClickOutside: boolean;
};

export const restingTooltip: TooltipState = {
  opened: false,
  waits: undefined,
  dismissed: false,
};

export function tooltipEvents(events: {
  readonly hover?: boolean;
  readonly focus?: boolean;
  readonly click?: boolean;
}): Pick<TooltipSettings, "opensOnHover" | "opensOnFocus" | "opensOnPress"> {
  const opensOnPress = events.click ?? false;
  return {
    opensOnHover: !opensOnPress && (events.hover ?? true),
    opensOnFocus: !opensOnPress && (events.focus ?? true),
    opensOnPress,
  };
}

const settled = (state: TooltipState, opened: boolean): TooltipState => ({
  ...state,
  opened,
  waits: undefined,
});

function afterPointerMoves(state: TooltipState, settings: TooltipSettings): TooltipState {
  if (!settings.opensOnHover || state.dismissed) return state;
  if (!state.opened && settings.openDelays) return { ...state, waits: "open" };
  return settled(state, true);
}

function afterPointerLeaves(state: TooltipState, settings: TooltipSettings): TooltipState {
  const unblocked = { ...state, dismissed: false };
  if (!settings.opensOnHover) return unblocked;
  if (state.opened && settings.closeDelays) return { ...unblocked, waits: "close" };
  return settled(unblocked, false);
}

function afterFocusLeaves(state: TooltipState, settings: TooltipSettings): TooltipState {
  const unblocked = { ...state, dismissed: false };
  return settings.opensOnFocus && state.opened ? settled(unblocked, false) : unblocked;
}

const closes = (state: TooltipState): TooltipState => settled(state, false);

const answers: Readonly<
  Record<TooltipAsk, (state: TooltipState, settings: TooltipSettings) => TooltipState>
> = {
  "pointer-enters": (state, settings) =>
    afterPointerMoves({ ...state, dismissed: false }, settings),
  "pointer-moves": afterPointerMoves,
  "pointer-leaves": afterPointerLeaves,
  "focus-arrives": (state, { opensOnFocus }) =>
    opensOnFocus && !state.dismissed ? settled(state, true) : state,
  "focus-leaves": afterFocusLeaves,
  press: (state, { opensOnPress }) => (opensOnPress ? settled(state, !state.opened) : state),
  "outside-press": (state, { closeOnClickOutside }) =>
    state.opened && closeOnClickOutside ? closes(state) : state,
  escape: (state, { closeOnEscape }) =>
    state.opened && closeOnEscape ? { ...closes(state), dismissed: true } : state,
  "delay-ends": (state) =>
    state.waits === undefined ? state : settled(state, state.waits === "open"),
  "agent-open": (state) => settled(state, true),
  "agent-close": closes,
  "group-moves-on": closes,
  "target-goes": () => restingTooltip,
};

export function tooltipAfter(
  ask: TooltipAsk,
  state: TooltipState,
  settings: TooltipSettings,
): TooltipState {
  if (settings.controlled || settings.disabled) return state;
  return answers[ask](state, settings);
}
