import { CounterExample } from "#/src/hook-examples/CounterExample.tsx";
import type { HookExampleSet } from "#/src/hook-examples/HookExamples.tsx";
import { InputStateExample } from "#/src/hook-examples/InputStateExample.tsx";
import { ListStateExample } from "#/src/hook-examples/ListStateExample.tsx";
import { MapExample } from "#/src/hook-examples/MapExample.tsx";
import { PreviousExample } from "#/src/hook-examples/PreviousExample.tsx";
import { QueueExample } from "#/src/hook-examples/QueueExample.tsx";
import { SetExample } from "#/src/hook-examples/SetExample.tsx";
import { SetStateExample } from "#/src/hook-examples/SetStateExample.tsx";
import { StateHistoryExample } from "#/src/hook-examples/StateHistoryExample.tsx";
import { ToggleExample } from "#/src/hook-examples/ToggleExample.tsx";
import { UncontrolledExample } from "#/src/hook-examples/UncontrolledExample.tsx";
import { ValidatedStateExample } from "#/src/hook-examples/ValidatedStateExample.tsx";

export const valueHooks = {
  createCounter: CounterExample,
  createToggle: ToggleExample,
  createInputState: InputStateExample,
  createPrevious: PreviousExample,
  createValidatedState: ValidatedStateExample,
  createStateHistory: StateHistoryExample,
  createSetState: SetStateExample,
  createListState: ListStateExample,
  createSet: SetExample,
  createMap: MapExample,
  createQueue: QueueExample,
  createUncontrolled: UncontrolledExample,
} satisfies HookExampleSet;
