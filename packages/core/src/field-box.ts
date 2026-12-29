import { createComponent, dynamic, type JSX } from "@solidjs/web";
import { createContext, merge, onCleanup, useContext } from "solid-js";

const Div = dynamic(() => "div");

export function FieldBox(props: JSX.HTMLAttributes<HTMLDivElement>): JSX.Element {
  return createComponent(Div, merge(props, { "data-field-box": "" }));
}

export type Ticket = { readonly take: () => boolean };

export function createTicket(): Ticket {
  let isFree = true;
  return {
    take: () => {
      if (!isFree) return false;
      isFree = false;
      onCleanup(() => {
        isFree = true;
      });
      return true;
    },
  };
}

export const FieldBoxContext = createContext<Ticket | null>(null);

export const takesTheFieldBox = (): boolean => useContext(FieldBoxContext)?.take() ?? false;
