import { isServer } from "@solidjs/web";
import { createSignal, onCleanup } from "solid-js";
import { type ClaimChange, claimStep, fieldHolderOf, holdsTheField } from "#/src/input-states.ts";

export function createFieldClaims<Input>() {
  let alive: readonly Input[] = [];
  const [changes, setChanges] = createSignal(0, { ownedWrite: true });
  const holder = (): Input | undefined => {
    changes();
    return fieldHolderOf(alive);
  };
  const move = (change: ClaimChange<Input>) => {
    const step = claimStep(alive, change);
    alive = step.alive;
    if (!isServer && step.holderChanged) setChanges((count) => count + 1);
  };
  return {
    holder,
    claim: (input: Input): (() => boolean) => {
      move({ joins: input });
      if (!isServer) onCleanup(() => move({ leaves: input }));
      return () => {
        changes();
        return holdsTheField(alive, input);
      };
    },
  };
}
