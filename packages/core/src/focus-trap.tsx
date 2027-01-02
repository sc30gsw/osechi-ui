import { type ComponentProps, isServer, type JSX } from "@solidjs/web";
import { children, createEffect, createMemo, createRenderEffect, untrack } from "solid-js";
import { createFocusTrap } from "@osechi/primitives";
import { defaultsWithoutLook, extend, withDefaults, withProps } from "#/src/parts.ts";
import type { Styling } from "#/src/part-props.ts";
import { VisuallyHidden } from "#/src/VisuallyHidden.tsx";

/** @public */
export type FocusTrapProps = {
  /** The element to hold Tab in. The trap renders no element of its own: while focus is in this one, Tab stays in it, and it does nothing for anything else. */
  children: JSX.Element;
  /** `false` lets Tab go. */
  active?: boolean;
  /** Receives the element the trap holds Tab in. */
  innerRef?: (element: HTMLElement) => void;
};

const isElement = (node: unknown): node is HTMLElement =>
  typeof HTMLElement !== "undefined" && node instanceof HTMLElement;

const defaults = defaultsWithoutLook<FocusTrapProps>("FocusTrap")({ active: true });

/** @public */
export function FocusTrap(rawProps: FocusTrapProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const resolved = children(() => props.children);
  const only = createMemo(() => {
    const [first, ...rest] = resolved.toArray();
    return isElement(first) && rest.length === 0 ? first : undefined;
  });
  const trap = createFocusTrap(() => props.active && Boolean(only()));
  const onlyInTheBrowser = () => (isServer ? undefined : only());
  createRenderEffect(onlyInTheBrowser, (element) => {
    if (element !== undefined) trap(element);
  });
  createEffect(only, (element) => {
    if (element !== undefined) untrack(() => props.innerRef)?.(element);
  });
  return <>{resolved()}</>;
}

/** @public */
export type FocusTrapInitialFocusProps = Omit<ComponentProps<"span">, keyof Styling> & Styling;

/** @public */
export function FocusTrapInitialFocus(props: FocusTrapInitialFocusProps): JSX.Element {
  return <VisuallyHidden tabindex={-1} data-autofocus="true" {...props} />;
}

FocusTrap.InitialFocus = FocusTrapInitialFocus;
FocusTrap.extend = extend<FocusTrapProps>;
FocusTrap.withProps = withProps(FocusTrap);
