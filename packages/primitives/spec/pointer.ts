import { type Accessor, createEffect, createMemo, onCleanup } from "solid-js";
import { expect } from "vite-plus/test";
import { branch } from "#/spec/branch.ts";
import type { PrimitiveBrowserEnv } from "#/spec/format.ts";

type Place = readonly [x: number, y: number];

type Finger = { readonly clientX: number; readonly clientY: number };

export const area = { left: 40, top: 20, width: 200, height: 100 } as const;

export function placedArea(offset = 0): HTMLElement {
  const element = document.createElement("div");
  Object.assign(element.style, {
    position: "fixed",
    left: `${area.left}px`,
    top: `${area.top + offset}px`,
    width: `${area.width}px`,
    height: `${area.height}px`,
  });
  document.body.append(element);
  return element;
}

export function inArea(x: number, y: number): Place {
  return [area.left + x * area.width, area.top + y * area.height];
}

export function mouse(target: EventTarget, type: string, [x, y]: Place = [0, 0]): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: type !== "mouseleave",
    cancelable: true,
    clientX: x,
    clientY: y,
  });
  target.dispatchEvent(event);
  return event;
}

export function touch(
  target: EventTarget,
  type: string,
  held: { readonly changed: readonly Place[]; readonly all?: readonly Place[] },
  cancelable = true,
): Event {
  const fingers = (places: readonly Place[]): Finger[] =>
    places.map(([clientX, clientY]) => ({ clientX, clientY }));
  const event = Object.assign(new Event(type, { bubbles: true, cancelable }), {
    changedTouches: fingers(held.changed),
    touches: fingers(held.all ?? held.changed),
  });
  target.dispatchEvent(event);
  return event;
}

export function selectionStarts(target: EventTarget): Event {
  const event = new Event("selectstart", { bubbles: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

export function nextFrame(): Promise<number> {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}

export async function taskAfterFrame(): Promise<void> {
  await nextFrame();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

export function stopsPropagation(element: Element, types: readonly string[]): void {
  for (const type of types) element.addEventListener(type, (event) => event.stopPropagation());
}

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

export async function errorsOnTheWindow(run: () => void | Promise<void>): Promise<string[]> {
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(String(event.error));
  };
  window.addEventListener("error", hear);
  try {
    await run();
  } finally {
    window.removeEventListener("error", hear);
  }
  return errors;
}

export function calledFromAnEffect(
  { mount, flush }: Pick<PrimitiveBrowserEnv, "mount" | "flush">,
  run: () => void,
): void {
  mount(() => createEffect(() => undefined, run));
  flush();
}

type Following = { ref: (element: HTMLElement) => void; active: () => boolean };

export async function letsGoOfADrag(
  { mount, flush }: Pick<PrimitiveBrowserEnv, "mount" | "flush">,
  create: () => Following,
  calls: string[],
  ended: readonly string[],
): Promise<void> {
  const element = placedArea();
  const { ref, active } = mount(create);
  const leave = branch(() => ref(element));
  flush();
  mouse(element, "mousedown", inArea(0.5, 0.25));
  await taskAfterFrame();
  flush();
  expect(active()).toBe(true);
  calls.length = 0;
  leave();
  element.remove();
  flush();
  expect({ active: active(), calls: [...calls] }).toEqual({ active: false, calls: [...ended] });
  mouse(document, "mousemove", inArea(0.75, 0.25));
  mouse(document, "mouseup", inArea(0.75, 0.25));
  await taskAfterFrame();
  expect(calls).toEqual([...ended]);
}

export async function callsNothingOnceDisposed(
  { mount, flush, unmount }: Pick<PrimitiveBrowserEnv, "mount" | "flush" | "unmount">,
  create: () => Following,
  calls: string[],
): Promise<void> {
  const element = placedArea();
  const { ref, active } = mount(create);
  ref(element);
  flush();
  mouse(element, "mousedown", inArea(0.5, 0.25));
  calls.length = 0;
  unmount();
  flush();
  mouse(document, "mousemove", inArea(0.75, 0.25));
  mouse(document, "mouseup", inArea(0.75, 0.25));
  mouse(element, "mousedown", inArea(0.5, 0.25));
  await taskAfterFrame();
  expect({ active: active(), calls }).toEqual({ active: false, calls: [] });
}

export async function callsNothingOnceRerun(
  { createSignal, mount, flush }: Pick<PrimitiveBrowserEnv, "createSignal" | "mount" | "flush">,
  create: () => Following,
  calls: string[],
): Promise<void> {
  const leaving = {
    "during a drag": () => undefined,
    "just after a release": () => mouse(document, "mouseup", inArea(0.75, 0.25)),
  };
  for (const [name, leave] of Object.entries(leaving)) {
    const element = placedArea();
    const [shown, setShown] = createSignal(true);
    mount(() => {
      const component = createMemo(() => {
        if (shown()) create().ref(element);
      });
      createEffect(component, () => undefined);
    });
    flush();
    mouse(element, "mousedown", inArea(0.5, 0.25));
    leave();
    calls.length = 0;
    setShown(false);
    flush();
    await taskAfterFrame();
    expect([name, ...calls]).toEqual([name]);
    element.remove();
  }
}

export async function hearsNoPressWhileDisposing(
  { mount, flush, unmount }: Pick<PrimitiveBrowserEnv, "mount" | "flush" | "unmount">,
  create: () => Following,
  heard: string[],
): Promise<void> {
  const element = placedArea();
  const { ref } = mount(() => {
    const following = create();
    onCleanup(() => mouse(element, "mousedown", inArea(0.5, 0.25)));
    return following;
  });
  ref(element);
  flush();
  unmount();
  await taskAfterFrame();
  expect(heard).toEqual([]);
}
