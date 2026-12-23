import { type JSX, ref as applied, render, spread } from "@solidjs/web";
import {
  createEffect,
  createMemo,
  createRenderEffect,
  createRoot,
  createSignal,
  createTrackedEffect,
  For,
  Loading,
  onCleanup,
  onSettled,
  Show,
} from "solid-js";
import { expect, expectTypeOf, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createEventListener, type ListenerOptions } from "#/src/index.ts";
import { flush, mount, mountOn } from "#/tests/support/browser-harness.ts";
import { attached, button, engineWait } from "#/tests/support/dom.ts";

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

function heardOn(setUp: (listen: (element: Element) => void) => void): Element[] {
  const heard: Element[] = [];
  mount(() =>
    setUp(
      createEventListener<string, Element>(ping, function () {
        heard.push(this);
      }),
    ),
  );
  flush();
  return heard;
}

function box(): HTMLElement {
  return attached(document.createElement("div"));
}

test.each([
  [
    "a native ref",
    (listen: (element: Element) => void, kept: HTMLElement) => applied(() => listen, kept),
  ],
  [
    "a spread",
    (listen: (element: Element) => void, kept: HTMLElement) => spread(kept, { ref: listen }),
  ],
])(
  "an element that one branch hands to the next through %s keeps its listener, until no branch has it",
  (_, put) => {
    const kept = box();
    const [branch, setBranch] = createSignal<"first" | "second" | "none">("first");
    const heard = heardOn((listen) => {
      onCleanup(
        render(
          () => (
            <Show
              when={branch() === "first"}
              fallback={
                <Show when={branch() === "second"}>
                  {(() => {
                    put(listen, kept);
                    return kept;
                  })()}
                </Show>
              }
            >
              {(() => {
                put(listen, kept);
                return kept;
              })()}
            </Show>
          ),
          box(),
        ),
      );
    });

    fire(kept);
    setBranch("second");
    flush();
    fire(kept);
    expect(heard).toEqual([kept, kept]);
    setBranch("none");
    flush();
    fire(kept);
    expect(heard).toEqual([kept, kept]);
  },
);

test("a listener on an element that two roots share stays until the last of them is disposed", () => {
  const shared = box();
  const roots: (() => void)[] = [];
  const heard = heardOn((listen) => {
    for (const _ of ["first", "second"]) {
      roots.push(
        createRoot((dispose) => {
          listen(shared);
          return dispose;
        }),
      );
    }
  });

  for (const dispose of roots) {
    fire(shared);
    dispose();
    flush();
  }
  fire(shared);
  expect(heard).toEqual([shared, shared]);
});

test("a computation that runs again with the same element keeps the listener as it is", () => {
  const kept = box();
  const heard: string[] = [];
  const [run, setRun] = createSignal(1);
  mount(() => {
    const listen = createEventListener(ping, () => heard.push(`run ${run()}`), { once: true });
    createRenderEffect(
      () => {
        run();
        listen(kept);
      },
      () => undefined,
    );
  });

  setRun(2);
  flush();
  fire(kept);
  setRun(3);
  flush();
  fire(kept);
  expect(heard).toEqual(["run 2"]);
});

test("a ref called in onSettled listens, with no diagnostic", () => {
  const target = box();
  const heard = heardOn((listen) => {
    onSettled(() => listen(target));
  });

  fire(target);
  expect(heard).toEqual([target]);
});

test.each([
  [
    "an effect callback",
    (target: () => HTMLElement, listen: (element: Element) => void) =>
      createEffect(target, (element) => listen(element)),
  ],
  [
    "a tracked effect",
    (target: () => HTMLElement, listen: (element: Element) => void) =>
      createTrackedEffect(() => listen(target())),
  ],
])(
  "a ref that %s calls follows it to its next element, as it has no branch to hold it",
  (_, follow) => {
    const [one, two, rendered] = [box(), box(), box()];
    const [target, setTarget] = createSignal(one);
    const heard = heardOn((listen) => {
      listen(rendered);
      follow(target, listen);
    });

    for (const element of [one, two, rendered]) fire(element);
    expect(heard.splice(0)).toEqual([one, rendered]);
    setTarget(two);
    flush();
    for (const element of [one, two, rendered]) fire(element);
    expect(heard).toEqual([two, rendered]);
  },
);

test("a computation that runs again before the listener is on leaves nothing on its first element", () => {
  const [first, second] = [box(), box()];
  const [target, setTarget] = createSignal(first);
  const heard: Element[] = [];
  const listen = mount(() =>
    createEventListener<string, Element>(ping, function () {
      heard.push(this);
    }),
  );

  const dispose = createRoot((end) => {
    createRenderEffect(
      () => listen(target()),
      () => undefined,
    );
    return end;
  });
  setTarget(second);
  flush();
  for (const element of [first, second]) fire(element);
  expect(heard).toEqual([second]);
  dispose();
});

test("a keyed Show moves the listener with its key, and a For that reorders its rows keeps each listener", () => {
  const heard: string[] = [];
  const [key, setKey] = createSignal("one");
  const [rows, setRows] = createSignal(["a", "b", "c"]);
  const find = rendered(() => {
    const ref = createEventListener<string, HTMLElement>(
      ping,
      function () {
        heard.push(this.id);
      },
      { once: true },
    );
    return (
      <>
        <Show when={key()} keyed>
          {(id) => <button id={id} ref={ref} />}
        </Show>
        <For each={rows()}>{(id) => <button id={id} ref={ref} />}</For>
      </>
    );
  });

  const [one, a, b] = [find("one"), find("a"), find("b")];
  fire(a);
  setKey("two");
  setRows(["c", "b", "a"]);
  flush();
  for (const element of [one, find("two"), a, b, find("c")]) fire(element);
  expect(heard).toEqual(["a", "two", "b", "c"]);
});

test("a branch that Loading retries has the listener on what it shows in the end, and on what it still shows while the next answer loads", async () => {
  const heard: Element[] = [];
  const answers = new Map(["x", "y"].map((name) => [name, Promise.withResolvers<string>()]));
  const [name, setName] = createSignal("x");
  const [shown, setShown] = createSignal(true);
  const tried: HTMLElement[] = [];
  const kept = box();
  const host = box();
  mount(() => {
    const ref = createEventListener<string, Element>(ping, function () {
      heard.push(this);
    });
    const answer = createMemo(() => answers.get(name())?.promise);
    onCleanup(
      render(
        () => (
          <Show when={shown()}>
            <Loading fallback="loading">
              {(() => {
                const element = document.createElement("div");
                tried.push(element);
                applied(() => ref, element);
                applied(() => ref, kept);
                element.append(kept, String(answer()));
                return element;
              })()}
            </Loading>
          </Show>
        ),
        host,
      ),
    );
  });
  const hearFromAll = () => {
    heard.length = 0;
    for (const element of [...tried, kept]) element.dispatchEvent(new Event(ping));
    return heard.map((element) => (element === kept ? "kept" : element.textContent));
  };

  answers.get("x")?.resolve("x");
  await expect.poll(hearFromAll, engineWait).toEqual(["x", "kept"]);
  setName("y");
  flush();
  expect(host.textContent).toBe("x");
  expect(hearFromAll()).toEqual(expect.arrayContaining(["x", "kept"]));
  answers.get("y")?.resolve("y");
  await expect.poll(hearFromAll, engineWait).toEqual(["y", "kept"]);
  setShown(false);
  flush();
  expect(hearFromAll()).toEqual([]);
});

test("an answer that one branch waits for leaves the listeners of the elements outside it as they are, and the rows that come and go meanwhile", async () => {
  const heard: string[] = [];
  const answer = Promise.withResolvers<string>();
  const [asked, setAsked] = createSignal(false);
  const [rows, setRows] = createSignal(["r1", "r2"]);
  const find = rendered(() => {
    const ref = createEventListener<string, HTMLElement>(ping, function () {
      heard.push(this.id);
    });
    const answered = createMemo(() => (asked() ? answer.promise : "none"));
    return (
      <>
        <Loading fallback="loading">
          <Show when={asked()} fallback={<button id="before" ref={ref} />}>
            <button id="after" ref={ref}>
              {answered()}
            </button>
          </Show>
        </Loading>
        <For each={rows()}>{(id) => <button id={id} ref={ref} />}</For>
      </>
    );
  });
  const heardFrom = (...elements: HTMLElement[]) => {
    heard.length = 0;
    for (const element of elements) fire(element);
    return [...heard];
  };

  const [before, r1, r2] = [find("before"), find("r1"), find("r2")];
  expect(heardFrom(before, r1, r2)).toEqual(["before", "r1", "r2"]);
  setAsked(true);
  flush();
  expect(find("before")).toBe(before);
  setRows(["r1", "r3"]);
  flush();
  expect(heardFrom(before, r1, r2, find("r3"))).toEqual(["before", "r1", "r3"]);
  setRows(["r3"]);
  flush();
  expect(heardFrom(before, r1, find("r3"))).toEqual(["before", "r3"]);
  answer.resolve("answered");
  await expect
    .poll(() => heardFrom(find("after"), find("r3")), engineWait)
    .toEqual(["after", "r3"]);
  expect(heardFrom(before)).toEqual([]);
});
