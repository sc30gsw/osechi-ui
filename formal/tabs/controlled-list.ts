import {
  destinationOf,
  isEnabled,
  isPress,
  type Key,
  type RovingList,
} from "#/formal/tabs/roving-list.ts";

export type ControlledConfig = { size: number; follows: boolean; refused: number | null };

export type Controlled = {
  value: number | null;
  focused: number | null;
  asked: number | undefined;
  stop: number;
};

function listOf(config: ControlledConfig): RovingList {
  return {
    size: config.size,
    disabled: new Set<number>(),
    vertical: false,
    rightToLeft: false,
    loop: true,
    selectsOnMove: true,
    deselects: false,
  };
}

function ask(state: Controlled, tab: number): Controlled {
  return tab === state.value ? state : { ...state, asked: tab };
}

function pressOn(config: ControlledConfig, state: Controlled, tab: number): Controlled {
  return tab === config.refused ? state : ask(state, tab);
}

export function clickIn(
  config: ControlledConfig,
  state: Controlled,
  tab: number,
): Controlled | undefined {
  if (state.asked !== undefined || !isEnabled(listOf(config), tab)) return undefined;
  const stop = tab === state.focused ? state.stop : (state.value ?? 0);
  return pressOn(config, { ...state, focused: tab, stop }, tab);
}

export function keyIn(
  config: ControlledConfig,
  state: Controlled,
  key: Key,
): Controlled | undefined {
  if (state.asked !== undefined || state.focused === null) return undefined;
  if (isPress(key)) return pressOn(config, state, state.focused);
  const to = destinationOf(listOf(config), state.focused, key);
  return to === state.focused ? undefined : ask({ ...state, focused: to, stop: to }, to);
}

export function appSelectsNoneIn(
  config: ControlledConfig,
  state: Controlled,
): Controlled | undefined {
  if (state.asked !== undefined || !config.follows || state.value === null) return undefined;
  return { ...state, value: null, focused: null, stop: 0 };
}

export function appHearsIn(config: ControlledConfig, state: Controlled): Controlled | undefined {
  if (state.asked === undefined) return undefined;
  if (!config.follows) return { ...state, asked: undefined };
  return {
    ...state,
    value: state.asked,
    stop: state.focused === null ? state.stop : state.focused,
    asked: undefined,
  };
}
