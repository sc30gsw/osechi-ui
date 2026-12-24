import {
  abandonClose,
  afterOpen,
  askClose,
  type Close,
  finishClose,
  type ModalsState,
} from "#/packages/modals/src/internal-order.ts";
import type { Successor } from "#/scripts/formal/differential.ts";
import { indexOrNoneIn, numbersIn, type Vars } from "#/scripts/formal/tla-value.ts";

const where = "ModalsManager";
const modals = [0, 1, 2] as const;
const all = 3;

type Entry = { readonly id: string };
type State = ModalsState<Entry>;

const entryOf = (modal: number): Entry => ({ id: String(modal) });
const numberOfEntry = ({ id }: Entry) => Number(id);
const closeOf = (modal: number): Close =>
  modal === all ? { closesAll: true } : { closes: String(modal) };

function stateIn(vars: Vars): State {
  const shown = indexOrNoneIn(vars.shown, where);
  const running = indexOrNoneIn(vars.running, where);
  return {
    modals: numbersIn(vars.modals, where).map(entryOf),
    shown: shown === null ? undefined : entryOf(shown),
    running: running === null ? undefined : closeOf(running),
  };
}

function numberOfClose(close: Close | undefined): number | null {
  if (close === undefined) return null;
  return "closesAll" in close ? all : Number(close.closes);
}

export function modalsManagerSuccessors(vars: Vars): Successor[] {
  const state = stateIn(vars);
  const step = (label: string, to: State, calls: readonly Entry[] = []): Successor => ({
    label,
    to: {
      modals: to.modals.map(numberOfEntry),
      shown: to.shown === undefined ? null : numberOfEntry(to.shown),
      running: numberOfClose(to.running),
      called: calls.map(numberOfEntry),
    },
  });
  const asked = (label: string, close: Close) => {
    const answer = askClose(state, close);
    return step(label, answer.state, answer.calls);
  };
  return [
    ...modals.map((modal) => step(`open_${modal}`, afterOpen(state, entryOf(modal)))),
    ...modals.map((modal) => asked(`close_${modal}`, closeOf(modal))),
    asked("closeAll", closeOf(all)),
    ...(state.running === undefined
      ? []
      : [step("finish", finishClose(state)), step("fail", abandonClose(state))]),
  ];
}
