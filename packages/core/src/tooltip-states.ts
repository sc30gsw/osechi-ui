export type TooltipAsk =
  | "pointer-enters"
  | "pointer-leaves"
  | "focus-arrives"
  | "focus-leaves"
  | "press"
  | "outside-press"
  | "escape"
  | "delay-ends"
  | "agent-open"
  | "agent-close"
  | "group-moves-on";

export type TooltipWait = "open" | "close" | undefined;

export type TooltipState = {
  readonly opened: boolean;
  readonly waits: TooltipWait;
  readonly focusBlocked: boolean;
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
  focusBlocked: false,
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

function afterPointerEnters(state: TooltipState, settings: TooltipSettings): TooltipState {
  if (!settings.opensOnHover) return state;
  if (!state.opened && settings.openDelays) return { ...state, waits: "open" };
  return settled(state, true);
}

function afterPointerLeaves(state: TooltipState, settings: TooltipSettings): TooltipState {
  const unblocked = { ...state, focusBlocked: false };
  if (!settings.opensOnHover) return unblocked;
  if (state.opened && settings.closeDelays) return { ...unblocked, waits: "close" };
  return settled(unblocked, false);
}

function afterFocusLeaves(state: TooltipState, settings: TooltipSettings): TooltipState {
  const unblocked = { ...state, focusBlocked: false };
  return settings.opensOnFocus && state.opened ? settled(unblocked, false) : unblocked;
}

export function tooltipAfter(
  ask: TooltipAsk,
  state: TooltipState,
  settings: TooltipSettings,
): TooltipState {
  if (settings.controlled || settings.disabled) return state;
  switch (ask) {
    case "pointer-enters":
      return afterPointerEnters(state, settings);
    case "pointer-leaves":
      return afterPointerLeaves(state, settings);
    case "focus-arrives":
      return settings.opensOnFocus && !state.focusBlocked ? settled(state, true) : state;
    case "focus-leaves":
      return afterFocusLeaves(state, settings);
    case "press":
      return settings.opensOnPress ? settled(state, !state.opened) : state;
    case "outside-press":
      return state.opened && settings.closeOnClickOutside ? settled(state, false) : state;
    case "escape":
      return state.opened && settings.closeOnEscape
        ? { opened: false, waits: undefined, focusBlocked: true }
        : state;
    case "delay-ends":
      return state.waits === undefined ? state : settled(state, state.waits === "open");
    case "agent-open":
      return settled(state, true);
    case "agent-close":
    case "group-moves-on":
      return settled(state, false);
    default: {
      const exhaustive: never = ask;
      return exhaustive;
    }
  }
}
