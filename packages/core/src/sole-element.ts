import { applyRef, type JSX, isServer } from "@solidjs/web";
import { createEffect, createMemo, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { classNamesIn } from "#/src/class-names.ts";
import type { AnyProps } from "#/src/headless.ts";
import { ariaValue } from "#/src/part-attributes.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { writeAttribute } from "#/src/write-attribute.ts";

const panels = new WeakSet<object>();

export function Panel(props: { readonly children: JSX.Element }): JSX.Element {
  const rendered = untrack(() => props.children);
  if (typeof rendered === "object" && rendered !== null) panels.add(rendered);
  return rendered;
}

const isPortalMarker = (rendered: unknown) =>
  !isServer && rendered instanceof Text && rendered.data === "";

const isPanel = (rendered: unknown) =>
  typeof rendered === "object" && rendered !== null && panels.has(rendered);

export const isContent = (rendered: unknown) =>
  rendersSomething(rendered) && !isPortalMarker(rendered) && !isPanel(rendered);

export function soleOf(rendered: unknown, refusal: string): unknown {
  const found = [rendered].flat(Number.POSITIVE_INFINITY).filter(isContent);
  const [sole] = found;
  if (found.length !== 1 || (typeof sole !== "object" && typeof sole !== "function")) {
    throw new Error(refusal);
  }
  if (!isServer && !(sole instanceof Element)) throw new Error(refusal);
  return sole;
}

export function attachedOnce<Rendered>(
  rendered: () => Rendered,
  sole: () => unknown,
  attach: (element: Element) => void,
): () => Rendered {
  const kept = createMemo(sole);
  const attached = createMemo(() => {
    const element = kept();
    if (!isServer && element instanceof Element) untrack(() => attach(element));
  });
  return () => {
    attached();
    return rendered();
  };
}

export const isHandler = (name: string) => /^on[A-Z]/.test(name);

function attributesOf(props: AnyProps): Readonly<Record<string, string>> {
  return Object.fromEntries(
    Object.keys(props)
      .filter((name) => name !== "class")
      .flatMap((name) => {
        const value = ariaValue(name, props[name]);
        if (value === true) return [[name, ""]];
        return typeof value === "string" || typeof value === "number"
          ? [[name, String(value)]]
          : [];
      }),
  );
}

export function attachProps(element: Element, props: AnyProps): void {
  const own = new Map([["id", element.getAttribute("id")]]);
  applyRef(props.ref as Parameters<typeof applyRef>[0], element);
  createEffect(
    () => Object.keys(props).filter(isHandler).join(" "),
    (names) => {
      const heard = new AbortController();
      for (const name of names.split(" ").filter(Boolean)) {
        element.addEventListener(
          name.slice(2).toLowerCase(),
          (event) =>
            callHandler(
              untrack(() => props[name]),
              event,
            ),
          heard,
        );
      }
      return () => heard.abort();
    },
  );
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
      for (const name of Object.keys(attributes)) {
        if (!own.has(name)) own.set(name, element.getAttribute(name));
      }
      for (const [name, value] of own) writeAttribute(element, name, attributes[name] ?? value);
    },
  );
}
