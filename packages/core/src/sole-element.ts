import { applyRef, type JSX, isServer } from "@solidjs/web";
import { children, createEffect, createMemo, omit, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { classNamesIn } from "#/src/class-names.ts";
import type { AnyProps } from "#/src/headless.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { writeAttribute } from "#/src/write-attribute.ts";

function soleOf(rendered: unknown, refusal: string): unknown {
  const found = [rendered].flat(Number.POSITIVE_INFINITY).filter(rendersSomething);
  const [sole] = found;
  if (found.length !== 1 || (typeof sole !== "object" && typeof sole !== "function")) {
    throw new Error(refusal);
  }
  if (!isServer && !(sole instanceof Element)) throw new Error(refusal);
  return sole;
}

type Render<Bound> = (props: Bound) => JSX.Element;

function isRender<Bound>(child: JSX.Element | Render<Bound>): child is Render<Bound> {
  return typeof child === "function" && child.length > 0;
}

export function renderSole<Bound extends AnyProps>(
  given: () => JSX.Element | Render<Bound>,
  bound: Bound,
  refusal: string,
): JSX.Element {
  const child = createMemo(given);
  const rendered = children(() => {
    const held = child();
    return isRender(held) ? held(bound) : held;
  });
  const prepared = createMemo(() => {
    const element = soleOf(rendered(), refusal);
    if (!isServer && !isRender(child()) && element instanceof Element) {
      untrack(() => attachProps(element, bound));
    }
    return rendered();
  });
  return prepared as unknown as JSX.Element;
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

function attachProps(element: Element, props: AnyProps): void {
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
      for (const name of [...own.keys()].filter((held) => !(held in attributes))) {
        writeAttribute(element, name, own.get(name));
      }
      for (const [name, value] of Object.entries(attributes)) {
        if (value === undefined && !own.has(name)) continue;
        if (!own.has(name)) own.set(name, element.getAttribute(name));
        writeAttribute(element, name, value ?? own.get(name));
      }
    },
  );
}
