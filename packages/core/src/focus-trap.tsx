import type { JSX } from "@solidjs/web";
import { children, createEffect, untrack } from "solid-js";
import { createFocusTrap } from "@osechi/primitives";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

export type FocusTrapProps = {
  /** The element to hold focus in. The trap renders no element of its own: it holds focus in this one, and does nothing for anything else. */
  children: JSX.Element;
  /** `false` lets focus go. */
  active?: boolean;
  /** Receives the element the trap holds focus in. */
  innerRef?: (element: HTMLElement) => void;
};

const isElement = (node: unknown): node is HTMLElement =>
  typeof HTMLElement !== "undefined" && node instanceof HTMLElement;

const defaults = defaultsOf<FocusTrapProps>("FocusTrap")({ active: true });

export function FocusTrap(rawProps: FocusTrapProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const trap = createFocusTrap(() => props.active);
  const resolved = children(() => props.children);
  createEffect(
    () => {
      const [only, ...rest] = resolved.toArray();
      return isElement(only) && rest.length === 0 ? only : undefined;
    },
    (element) => {
      if (element === undefined) return;
      trap(element);
      untrack(() => props.innerRef)?.(element);
    },
  );
  return <>{resolved()}</>;
}

FocusTrap.extend = extend<FocusTrapProps>;
FocusTrap.withProps = withProps(FocusTrap);
