import type { JSX } from "@solidjs/web";
import { createSignal, onFlush } from "solid-js";
import { userEvent } from "vite-plus/test/browser";

export type Held<Value> = {
  readonly given: () => Value | undefined;
  readonly changed: (to: Value) => void;
};

export type Case = {
  readonly view: (controlled: boolean, ask: () => void) => JSX.Element;
  readonly act: (target: HTMLElement, round: number) => Promise<void>;
  readonly state: (target: HTMLElement) => unknown;
  readonly last?: unknown;
};

export type Cases = Readonly<Record<string, Case>>;

/** The components whose cases are in a file of their own, which adds its name here, so that two new components never edit the same lines. */
export interface CasesInTheirOwnFiles {}

export function holding<Value>(
  first: Value,
  view: (held: Held<Value>) => JSX.Element,
): Case["view"] {
  return (controlled, ask) => {
    const [value, setValue] = createSignal<{ readonly now: Value }>({ now: first });
    return view({
      given: () => (controlled ? value().now : undefined),
      changed: (now) => {
        setValue({ now });
        if (controlled) onFlush(ask);
        else ask();
      },
    });
  };
}

export const press = (target: HTMLElement) => userEvent.click(target);
export const attribute = (name: string) => (target: HTMLElement) => target.getAttribute(name);
