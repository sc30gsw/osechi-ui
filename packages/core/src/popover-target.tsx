import { applyRef, type JSX, isServer } from "@solidjs/web";
import { children, createEffect, createMemo, omit, onCleanup, untrack } from "solid-js";
import { classNamesIn } from "#/src/class-names.ts";
import { type AnyProps } from "#/src/headless.ts";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { writeAttribute } from "#/src/write-attribute.ts";

/** @public */
export type PopoverTargetChildProps = {
  readonly id: string | undefined;
  readonly class: JSX.ClassValue;
  readonly ref: ((element: HTMLElement) => void)[];
  readonly "aria-haspopup": JSX.AriaAttributes["aria-haspopup"];
  readonly "aria-expanded": "true" | "false" | undefined;
  readonly "aria-controls": string | undefined;
};

/** @public */
export type PopoverTargetProps = Omit<
  JSX.HTMLAttributes<HTMLElement>,
  "children" | "class" | "style" | "id" | "ref"
> & {
  /** The element that opens the Popover, or a function that is given its props and spreads them on the element it returns. The server's HTML of an element has no ARIA attributes: the browser adds them once the page runs. That of a function has them. */
  children: JSX.Element | ((props: PopoverTargetChildProps) => JSX.Element);
  /** Goes on the element next to its own classes. */
  class?: JSX.ClassValue;
  /** The `aria-haspopup` of the element. */
  popupType?: "dialog" | "menu" | "listbox" | "tree" | "grid";
};

const defaults = defaultsOf<PopoverTargetProps>("PopoverTarget")({ popupType: "dialog" });

type TargetRender = (props: PopoverTargetChildProps) => JSX.Element;

function isRender(child: PopoverTargetProps["children"]): child is TargetRender {
  return typeof child === "function" && child.length > 0;
}

const refusal =
  "Popover.Target takes one element, a component that renders one, or a function that returns one. Text, a number, a fragment and several elements are not supported.";

function soleOf(rendered: unknown): unknown {
  const found = [rendered].flat(Number.POSITIVE_INFINITY).filter(rendersSomething);
  const [sole] = found;
  if (found.length !== 1 || (typeof sole !== "object" && typeof sole !== "function")) {
    throw new Error(refusal);
  }
  if (!isServer && !(sole instanceof Element)) throw new Error(refusal);
  return sole;
}

const isHandler = (name: string) => /^on[A-Z]/.test(name);

const writtenApart = (name: PropertyKey) =>
  name === "class" || name === "ref" || (typeof name === "string" && isHandler(name));

function attributesOf(props: AnyProps): Record<string, string | undefined> {
  return Object.fromEntries(
    Object.entries(omit(props, writtenApart)).map(([name, value]) => {
      if (value === true) return [name, name.startsWith("aria-") ? "true" : ""];
      if (value === false) return [name, name.startsWith("aria-") ? "false" : undefined];
      const written = typeof value === "string" || typeof value === "number";
      return [name, written ? String(value) : undefined];
    }),
  );
}

function attach(element: Element, props: AnyProps): void {
  const own = new Map([["id", element.getAttribute("id")]]);
  applyRef(props.ref as Parameters<typeof applyRef>[0], element);
  const heard = new AbortController();
  onCleanup(() => heard.abort());
  for (const name of Object.keys(props).filter(isHandler)) {
    element.addEventListener(
      name.slice(2).toLowerCase(),
      (event) => (props[name] as (event: Event) => void)(event),
      heard,
    );
  }
  createEffect(
    () => classNamesIn(props.class as JSX.ClassValue),
    (given) => {
      const added = given.filter((name) => !element.classList.contains(name));
      element.classList.add(...added);
      return () => element.classList.remove(...added);
    },
  );
  createEffect(
    () => attributesOf(props),
    (attributes) => {
      for (const [name, value] of Object.entries(attributes)) {
        if (value === undefined && !own.has(name)) continue;
        if (!own.has(name)) own.set(name, element.getAttribute(name));
        writeAttribute(element, name, value ?? own.get(name));
      }
    },
  );
}

/** @public */
export function PopoverTarget(rawProps: PopoverTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.Target");
  const bound = popover.bindTarget(omit(props, "children", "popupType"), () => props.popupType);
  const given = createMemo(() => props.children);
  const target = children(() => {
    const child = given();
    return isRender(child) ? child(bound) : child;
  });
  const prepared = createMemo(() => {
    const rendered = target();
    const element = soleOf(rendered);
    if (!isServer && !isRender(given()) && element instanceof Element) {
      untrack(() => attach(element, bound));
    }
    return rendered;
  });
  return <>{prepared()}</>;
}

PopoverTarget.extend = extend<PopoverTargetProps>;
PopoverTarget.withProps = withProps(PopoverTarget);
