import { type Accessor, createMemo, createRenderEffect } from "solid-js";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Point = readonly [x: number, y: number];

type Replaced = PrimitiveBrowserEnv["replaced"];

const reachesThePage = { bubbles: true, cancelable: true, composed: true };

export function optionsThatLoad(flush: () => void): {
  later: <T>(value: T) => Accessor<T>;
  load: () => Promise<void>;
} {
  const answer = Promise.withResolvers<void>();
  return {
    later: (value) => createMemo(() => answer.promise.then(() => value)),
    load: async () => {
      answer.resolve();
      await new Promise((resolve) => setTimeout(resolve));
      flush();
    },
  };
}

export function waitsForAnswerOf(value: () => unknown): void {
  const answered = value();
  const answer = createMemo(() =>
    value() === answered ? undefined : new Promise<undefined>(() => undefined),
  );
  createRenderEffect(answer, () => undefined);
}

export function nextReportedError(): Promise<unknown> {
  const { promise, resolve } = Promise.withResolvers<unknown>();
  const take = (event: ErrorEvent) => {
    event.preventDefault();
    event.stopImmediatePropagation();
    resolve(event.error);
  };
  window.addEventListener("error", take, { capture: true, once: true });
  return promise;
}

export function placed(styles: Readonly<Record<string, string>> = {}, tag = "div"): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = tag;
  Object.assign(element.style, { width: "100px", height: "50px", margin: "0" }, styles);
  document.body.append(element);
  return element;
}

export function childOf(parent: Element, tag: string, className = ""): HTMLElement {
  const child = document.createElement(tag);
  child.className = className;
  child.textContent = className || tag;
  parent.append(child);
  return child;
}

export function inShadowOf(host: Element): HTMLElement {
  const inside = placed();
  host.attachShadow({ mode: "open" }).append(inside);
  return inside;
}

export function editedTextIn(parent: Element): Text {
  const text = document.createTextNode("text the user edits");
  const field = childOf(parent, "div");
  field.contentEditable = "true";
  field.replaceChildren(text);
  return text;
}

export function mouse(
  target: EventTarget,
  type: string,
  [clientX, clientY]: Point = [0, 0],
  button = 0,
): MouseEvent {
  const bubbles = type !== "mouseleave";
  const event = new MouseEvent(type, { ...reachesThePage, bubbles, clientX, clientY, button });
  target.dispatchEvent(event);
  return event;
}

export function touch(
  target: Element,
  type: string,
  points: readonly Point[] = [[0, 0]],
  changed: readonly Point[] = points,
): Event {
  const touches = (given: readonly Point[]) =>
    given.map(([clientX, clientY], identifier) => ({ identifier, target, clientX, clientY }));
  const event = Object.assign(new Event(type, reachesThePage), {
    touches: touches(points),
    changedTouches: touches(changed),
  });
  target.dispatchEvent(event);
  return event;
}

export function pointerAt(
  target: EventTarget,
  type: string,
  [clientX, clientY]: Point = [0, 0],
  { time = 0, ...init }: PointerEventInit & { time?: number } = {},
): PointerEvent {
  const event = new PointerEvent(type, {
    ...reachesThePage,
    pointerId: 1,
    ...init,
    clientX,
    clientY,
  });
  Object.defineProperty(event, "timeStamp", { value: time });
  target.dispatchEvent(event);
  return event;
}

export function selectionStarts(target: Node): boolean {
  return target.dispatchEvent(new Event("selectstart", { bubbles: true, cancelable: true }));
}

export function nativeDragStarts(target: Element): boolean {
  return target.dispatchEvent(new DragEvent("dragstart", reachesThePage));
}

export function withHeldTimers(
  replaced: Replaced,
  run: (passes: (milliseconds: number) => void, waiting: () => number) => void,
): void {
  const clock = { now: 0, next: 1 };
  const timers = new Map<number, { at: number; call: () => void }>();
  const hold = (call: () => void, delay = 0) => {
    const id = clock.next;
    clock.next += 1;
    timers.set(id, { at: clock.now + delay, call });
    return id;
  };
  const release = (id: unknown) => {
    timers.delete(Number(id));
  };
  const passes = (milliseconds: number) => {
    clock.now += milliseconds;
    for (const [id, { at, call }] of timers) {
      if (at > clock.now) continue;
      timers.delete(id);
      call();
    }
  };
  const restores = [
    replaced(window, "setTimeout", hold as unknown as typeof window.setTimeout),
    replaced(window, "clearTimeout", release),
  ];
  try {
    run(passes, () => timers.size);
  } finally {
    for (const restore of restores) restore();
  }
}
