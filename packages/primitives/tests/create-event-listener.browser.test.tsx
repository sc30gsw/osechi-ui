import { type JSX, render } from "@solidjs/web";
import { createSignal, For, onCleanup, Show } from "solid-js";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createEventListener, type ListenerOptions } from "#/src/index.ts";
import { flush, mount, mountOn } from "#/tests/support/browser-harness.ts";
import { attached, button } from "#/tests/support/dom.ts";

const ping = "osechi-ping";

function fire(target: EventTarget, type = ping): void {
  target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
}

function rendered(view: () => JSX.Element): (id: string) => HTMLElement {
  const host = attached(document.createElement("div"));
  mount(() => onCleanup(render(view, host)));
  return (id) => {
    const element = host.querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`nothing on the page has the id ${id}`);
    return element;
  };
}

function Spread(props: JSX.IntrinsicElements["button"]): JSX.Element {
  return <button {...props} />;
}

test("it listens on the element its ref received, with the event its map gives", async () => {
  const seen: string[] = [];
  const target = button("Save");
  mountOn(
    () => createEventListener("click", (event) => seen.push(`${event.type} ${event.button}`)),
    target,
  );

  await userEvent.click(target);
  expect(seen).toEqual(["click 0"]);
});

test("it takes an SVG element, with the SVG event map", async () => {
  const seen: string[] = [];
  const svg = attached(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
  svg.setAttribute("width", "40");
  svg.setAttribute("height", "40");
  mountOn(
    () =>
      createEventListener<"pointerdown", SVGSVGElement>("pointerdown", (event) =>
        seen.push(`${event.type} ${event.pointerType}`),
      ),
    svg,
  );

  await userEvent.click(svg);
  expect(seen).toEqual(["pointerdown mouse"]);
});

test("a change of the type moves the listener", () => {
  const seen: string[] = [];
  const target = button("Target");
  const [type, setType] = createSignal(ping);
  mountOn(() => createEventListener(type, (event) => seen.push(event.type)), target);

  fire(target);
  setType("osechi-pong");
  flush();
  fire(target, ping);
  fire(target, "osechi-pong");
  expect(seen).toEqual([ping, "osechi-pong"]);
});

test("a change from capture to bubble removes the listener with the options it was added with", () => {
  const seen: string[] = [];
  const parent = attached(document.createElement("div"));
  const child = attached(document.createElement("span"), parent);
  child.addEventListener(ping, (event) => event.stopPropagation());
  const [options, setOptions] = createSignal<ListenerOptions>(true);
  mountOn(() => createEventListener(ping, () => seen.push("parent"), options), parent);

  fire(child);
  setOptions({ capture: false });
  flush();
  fire(child);
  fire(parent);
  expect(seen).toEqual(["parent", "parent"]);
});

test("the listener is called with its element as this, typed as the element", () => {
  const seen: EventTarget[] = [];
  const target = button("Save");
  mountOn(
    () =>
      createEventListener<"click", HTMLButtonElement>("click", function (event) {
        expectTypeOf(this).toEqualTypeOf<HTMLButtonElement>();
        expectTypeOf(event).toEqualTypeOf<PointerEvent>();
        seen.push(this);
      }),
    target,
  );

  target.click();
  expect(seen).toEqual([target]);
});

test("one ref listens on every element it is on, and lets go of those a Show takes away", () => {
  const heard: string[] = [];
  const [shown, setShown] = createSignal(true);
  const find = rendered(() => {
    const ref = createEventListener<string, HTMLElement>(ping, function () {
      heard.push(this.id);
    });
    return (
      <>
        <button id="stays" ref={ref} />
        <Show when={shown()}>
          <button id="native" ref={ref} />
          <Spread id="spread" ref={ref} />
        </Show>
      </>
    );
  });
  const heardFrom = (...elements: HTMLElement[]) => {
    heard.length = 0;
    for (const element of elements) fire(element);
    return [...heard];
  };

  const first = [find("stays"), find("native"), find("spread")];
  expect(heardFrom(...first)).toEqual(["stays", "native", "spread"]);
  setShown(false);
  flush();
  expect(heardFrom(...first)).toEqual(["stays"]);
  setShown(true);
  flush();
  expect(heardFrom(...first)).toEqual(["stays"]);
  expect(heardFrom(find("native"), find("spread"))).toEqual(["native", "spread"]);
});

test("a row that comes or goes leaves the listener of every other row as it is", () => {
  const heard: string[] = [];
  const [rows, setRows] = createSignal(["a", "b"]);
  const find = rendered(() => {
    const ref = createEventListener<string, HTMLElement>(
      ping,
      function () {
        heard.push(this.id);
      },
      { once: true },
    );
    return <For each={rows()}>{(id) => <button id={id} ref={ref} />}</For>;
  });

  const [a, b] = [find("a"), find("b")];
  fire(a);
  setRows(["a", "c"]);
  flush();
  for (const element of [a, b, find("c")]) fire(element);
  expect(heard).toEqual(["a", "c"]);
});

test("an element whose other props change keeps its listener", () => {
  const heard: string[] = [];
  const [label, setLabel] = createSignal("one");
  const find = rendered(() => {
    const ref = createEventListener(ping, () => heard.push(label()));
    return <Spread id="target" title={label()} ref={[ref]} />;
  });

  fire(find("target"));
  setLabel("two");
  flush();
  expect(find("target").title).toBe("two");
  fire(find("target"));
  expect(heard).toEqual(["one", "two"]);
});
