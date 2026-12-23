type Entry = { readonly id: string };

export type Close = { readonly closes: string } | { readonly closesAll: true };

export type ModalsState<Each extends Entry> = {
  readonly modals: readonly Each[];
  readonly shown: Each | undefined;
  readonly running: Close | undefined;
};

function hasModal<Each extends Entry>(state: ModalsState<Each>, id: string): boolean {
  return state.modals.some((each) => each.id === id);
}

export function afterOpen<Each extends Entry>(
  state: ModalsState<Each>,
  entry: Each,
): ModalsState<Each> {
  if (hasModal(state, entry.id)) return state;
  return { ...state, modals: [...state.modals, entry], shown: entry };
}

function without<Each extends Entry>(state: ModalsState<Each>, close: Close): ModalsState<Each> {
  const modals =
    "closesAll" in close ? [] : state.modals.filter((each) => each.id !== close.closes);
  return { ...state, modals, shown: modals.at(-1) ?? state.shown };
}

function closedBy<Each extends Entry>(state: ModalsState<Each>, close: Close): readonly Each[] {
  return "closesAll" in close
    ? state.modals.toReversed()
    : state.modals.filter((each) => each.id === close.closes);
}

export function askClose<Each extends Entry>(
  state: ModalsState<Each>,
  close: Close,
): { readonly state: ModalsState<Each>; readonly calls: readonly Each[] } {
  if (state.running !== undefined) return { state: without(state, close), calls: [] };
  const calls = closedBy(state, close);
  return { state: calls.length === 0 ? state : { ...state, running: close }, calls };
}

export function finishClose<Each extends Entry>(state: ModalsState<Each>): ModalsState<Each> {
  return state.running === undefined
    ? state
    : { ...without(state, state.running), running: undefined };
}

export function abandonClose<Each extends Entry>(state: ModalsState<Each>): ModalsState<Each> {
  return { ...state, running: undefined };
}
