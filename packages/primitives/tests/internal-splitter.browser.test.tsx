import { render } from "@solidjs/web";
import { createMemo, createSignal, For, Loading, onCleanup, Show, untrack } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { tellingCalls } from "#/spec/splitter-calls.ts";
import { createSplitter, type SplitterPanel, type SplitterPaneSize } from "#/src/index.ts";
import { flush, mount, record, unmount, watch } from "#/tests/support/browser-harness.ts";
import { attached, box, nextTask, settled } from "#/tests/support/dom.ts";
import {
  halves,
  logged,
  pointerAt,
  pressed,
  renderedSplitter,
} from "#/tests/support/splitter-panes.tsx";

function handleIn(host: Element): Element {
  const handle = host.querySelector("[data-index]");
  if (handle === null) throw new Error("the handle is not on the page");
  return handle;
}

test("in pixels a fixed pane reads its size from the container, and again when the container resizes", async () => {
  const { splitter, container, value } = logged({
    panels: [{ defaultSize: 25 }, { defaultSize: "200px", min: "100px" }, { defaultSize: 75 }],
  });

  expect(splitter.pixelMode()).toBe(true);
  await expect.poll(() => [value(0), value(1)]).toEqual(["200", "200"]);
  container.style.width = "600px";
  await expect.poll(() => [value(0), value(1)]).toEqual(["100", "200"]);
});

test("in pixels a key and a drag write each pane in its own unit", () => {
  const { splitter, handle } = logged({
    panels: [{ defaultSize: "200px" }, { defaultSize: 100 }],
    step: "10px",
  });

  pressed(handle(), "ArrowRight");
  expect(splitter.sizes()).toEqual(["210px", 79]);
  pointerAt("pointerdown", handle(), 100);
  pointerAt("pointerup", document, 150);
  flush();
  expect(splitter.sizes()).toEqual(["260px", 74]);
});

test("panes stacked vertically share the height that their handles and margins leave", () => {
  const { container, handle, value } = logged({ panels: halves, orientation: "vertical" });
  container.style.height = "500px";
  handle().style.cssText = "height: 50px; margin: 10px 100px 20px 200px";

  pointerAt("pointerdown", handle(), 0, { clientY: 100 });
  pointerAt("pointerup", document, 0, { clientY: 142 });
  flush();
  expect(value()).toBe("60");
});

test("a handle that is out of the flow takes no room", () => {
  for (const position of ["absolute", "fixed"]) {
    const { container, handle, value } = logged({ panels: halves });
    container.style.width = "200px";
    handle().style.cssText = `position: ${position}; width: 100px; height: 50px`;

    pointerAt("pointerdown", handle(), 100);
    pointerAt("pointerup", document, 120);
    flush();
    expect(value()).toBe("60");
  }
});

test("a size in rem follows the font size of the page", async () => {
  document.documentElement.style.fontSize = "20px";
  onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
  const { value } = logged({ panels: [{ defaultSize: "10rem" }, { defaultSize: 100 }] });
  await expect.poll(() => value()).toBe("200");
});

test("a step, a step with Shift or a size in pixels makes the splitter count in pixels", () => {
  const inPixels = (options: Partial<Parameters<typeof renderedSplitter>[0]>) =>
    renderedSplitter({ panels: halves, ...options }).splitter.pixelMode();
  expect([
    inPixels({}),
    inPixels({ step: "10px" }),
    inPixels({ shiftStep: "10px" }),
    inPixels({ sizes: () => ["200px", 50] }),
  ]).toEqual([false, true, true, true]);
});

test("sizes given in another number than the panes leave each pane its default size", () => {
  const { splitter } = logged({ panels: halves, sizes: () => [20, 30, 50] });
  expect(splitter.sizes()).toEqual([50, 50]);
});

test("in pixels another orientation reads the container again along its new axis", async () => {
  const [orientation, setOrientation] = createSignal<"horizontal" | "vertical">("horizontal");
  const { container, handle } = logged({
    panels: [{ defaultSize: "200px" }, { defaultSize: 100 }],
    orientation,
  });
  container.style.height = "500px";
  const greatest = () => handle().getAttribute("aria-valuemax");
  await expect.poll(greatest).toBe("1000");
  setOrientation("vertical");
  flush();
  await expect.poll(greatest).toBe("500");
});

test("in pixels a container that is hidden keeps the sizes, and its handle asks for none", async () => {
  const { splitter, container, handle, value, calls } = logged({
    panels: [{ defaultSize: "200px", min: "100px" }, { defaultSize: 100 }],
  });
  await expect.poll(() => value()).toBe("200");
  container.style.display = "none";
  await settled();
  await settled();
  pressed(handle(), "ArrowRight");
  expect(splitter.sizes()).toEqual(["200px", 100]);
  expect(calls).toEqual([]);
});

test("in pixels a limit that changes during a drag holds for the rest of it", () => {
  const [max, setMax] = createSignal<SplitterPaneSize>("800px");
  const { splitter, handle } = logged({
    panels: () => [{ defaultSize: "200px", max: max() }, { defaultSize: 100 }],
  });

  pointerAt("pointerdown", handle(), 100);
  setMax("300px");
  flush();
  pointerAt("pointerup", document, 600);
  flush();
  expect(splitter.sizes()[0]).toBe("300px");
});

test("in pixels a handle that arrives later takes its room from the panes", async () => {
  const [shown, setShown] = createSignal(false);
  const host = attached(document.createElement("div"));
  const Panes = () => {
    const splitter = createSplitter<HTMLDivElement>({
      panels: [{ defaultSize: "100px" }, { defaultSize: 50 }, { defaultSize: 50 }],
    });
    const style = { flex: "none", width: "100px" };
    return (
      <div ref={splitter.ref} style={{ display: "flex", width: "1000px" }}>
        <div {...splitter.getHandleProps({ index: 0 })} style={style} />
        <Show when={shown()}>
          <div {...splitter.getHandleProps({ index: 1 })} style={style} />
        </Show>
      </div>
    );
  };
  const dispose = render(() => <Panes />, host);
  onTestFinished(dispose);
  const greatest = () => handleIn(host).getAttribute("aria-valuemax");

  await expect.poll(greatest).toBe("500");
  setShown(true);
  flush();
  await expect.poll(greatest).toBe("450");
  dispose();
  flush();
});

test("a pointer that something in the handle loses leaves the drag going", () => {
  const { handle, calls } = logged({ panels: halves });
  const child = attached(document.createElement("span"), handle());

  pointerAt("pointerdown", handle(), 500);
  pointerAt("lostpointercapture", child, 500);
  pointerAt("pointerup", document, 600);
  expect(calls.map(([kind]) => kind)).toEqual(["start", "sizes", "end"]);
});

test("a second pointer that leaves the handle does not capture the one that pressed its child", async () => {
  const { handle } = logged({ panels: halves });
  handle().style.height = "80px";
  const button = document.createElement("button");
  button.style.cssText = "display: block; width: 60px; height: 40px";
  handle().append(button);
  const captured = record(handle(), "gotpointercapture");
  const released = record(button, "pointerup");

  await userEvent.pointer([{ target: button, keys: "[MouseLeft>]" }]);
  pointerAt("pointerleave", handle(), 0, { pointerId: 99 });
  await userEvent.pointer([{ target: button, keys: "[/MouseLeft]" }]);
  await expect.poll(() => released.length).toBe(1);
  expect(captured).toEqual([]);
});

test("another number of panes gives each its default size, and a drag across the change resizes nothing", () => {
  const [panels, setPanels] = createSignal(halves);
  const { splitter, handle, calls } = logged({ panels });
  splitter.setSizes([30, 70]);
  flush();

  pointerAt("pointerdown", handle(), 100);
  setPanels([{ defaultSize: 20 }, { defaultSize: 20 }, { defaultSize: 60 }]);
  flush();
  pointerAt("pointerup", document, 300);
  flush();
  expect(splitter.sizes()).toEqual([20, 20, 60]);
  expect(calls).toEqual([
    ["sizes", 30, 70],
    ["start", 0],
    ["end", 0, 20, 20, 60],
  ]);
});

test("an app that refuses an expand gets the same size asked for at the next one", () => {
  const [sizes, setSizes] = createSignal<readonly SplitterPaneSize[]>([40, 60]);
  const asked: (readonly SplitterPaneSize[])[] = [];
  const { splitter } = logged({
    panels: [{ defaultSize: 30, collapsible: true }, { defaultSize: 70 }],
    sizes,
    onSizeChange: (next) => asked.push(next),
  });

  splitter.collapse(0);
  setSizes([0, 100]);
  flush();
  splitter.expand(0);
  flush();
  splitter.expand(0);
  flush();
  expect(asked).toEqual([
    [0, 100],
    [40, 60],
    [40, 60],
  ]);
});

test("sizes set in onCollapseChange are the ones the splitter takes", () => {
  const { splitter } = logged({
    panels: [{ defaultSize: 30, collapsible: true }, { defaultSize: 35 }, { defaultSize: 35 }],
    onCollapseChange: (_index, collapsed) =>
      splitter.setSizes(collapsed ? [0, 50, 50] : [20, 40, 40]),
  });

  splitter.collapse(0);
  flush();
  expect(splitter.sizes()).toEqual([0, 50, 50]);
  splitter.expand(0);
  flush();
  expect(splitter.sizes()).toEqual([20, 40, 40]);
});

test("a limit that changes during a drag holds for the rest of it", () => {
  const [max, setMax] = createSignal(80);
  const { splitter, handle } = logged({
    panels: () => [{ defaultSize: 50, max: max() }, { defaultSize: 50 }],
  });

  pointerAt("pointerdown", handle(), 100);
  setMax(60);
  flush();
  pointerAt("pointerup", document, 900);
  flush();
  expect(splitter.sizes()).toEqual([60, 40]);
});

test("a limit that turns to pixels during a drag waits for the next one", () => {
  const [min, setMin] = createSignal<SplitterPaneSize>(10);
  const { splitter, handle } = logged({
    panels: () => [{ defaultSize: 50, min: min() }, { defaultSize: 50 }],
  });

  pointerAt("pointerdown", handle(), 100);
  setMin("200px");
  flush();
  pointerAt("pointerup", document, 300);
  flush();
  expect(splitter.sizes()).toEqual([70, 30]);
});

test("a handle disabled as its drag starts ends the drag there, once, when the release started it", () => {
  const [disabled, setDisabled] = createSignal(false);
  const { handle, calls } = logged(
    {
      panels: halves,
      onResizeStart: () => {
        setDisabled(true);
        flush();
      },
    },
    disabled,
  );

  pointerAt("pointerdown", handle(), 100);
  pointerAt("pointerup", document, 300);
  flush();
  expect(calls).toEqual([["end", 0, 50, 50]]);
});

test("panes that turn from shares to pixels are fitted in a container that kept its size", async () => {
  const fixed: readonly SplitterPanel[] = [
    { defaultSize: "200px", min: "200px" },
    { defaultSize: 100 },
  ];
  const [panels, setPanels] = createSignal(fixed);
  const { splitter, value } = logged({ panels });
  await expect.poll(() => value()).toBe("200");

  setPanels(halves);
  splitter.setSizes([5, 95]);
  flush();
  setPanels(fixed);
  flush();
  await expect.poll(() => value()).toBe("200");
});

test("panes in a new number are fitted when the handles take no room", async () => {
  const [panels, setPanels] = createSignal<readonly SplitterPanel[]>([
    { defaultSize: "400px" },
    { defaultSize: 100 },
  ]);
  const { value } = logged({ panels });
  await expect.poll(() => value()).toBe("400");

  setPanels([{ defaultSize: "200px", min: "300px" }, { defaultSize: 50 }, { defaultSize: 50 }]);
  flush();
  await expect.poll(() => value()).toBe("300");
});

test("the panes show once the sizes that a Loading beside the handle waits for are there", async () => {
  const answer = Promise.withResolvers<readonly SplitterPaneSize[]>();
  const host = attached(document.createElement("div"));
  const Panes = () => {
    const sizes = createMemo(() => answer.promise);
    const splitter = createSplitter<HTMLDivElement>({ panels: halves, sizes });
    return (
      <div ref={splitter.ref}>
        <Loading fallback="loading">
          <div>{splitter.sizes().join(" and ")}</div>
          <div {...splitter.getHandleProps({ index: 0 })} />
        </Loading>
      </div>
    );
  };
  onTestFinished(render(() => <Panes />, host));
  flush();
  expect(host.textContent).toBe("loading");

  answer.resolve([40, 60]);
  await expect.poll(() => host.textContent).toBe("40 and 60");
});

test("each handle on the page takes its room once, as panes come, go and change places", async () => {
  const names = ["one", "two", "three"];
  const [shown, setShown] = createSignal(names);
  const host = attached(document.createElement("div"));
  const Panes = () => {
    const splitter = createSplitter<HTMLDivElement>({
      panels: () => shown().map((_name, index) => ({ defaultSize: index === 0 ? "100px" : 50 })),
    });
    return (
      <div ref={splitter.ref} style={{ display: "flex", width: "1000px" }}>
        <For each={shown().slice(1)}>
          {(_name, index) => (
            <div
              {...splitter.getHandleProps({ index: index() })}
              style={{ flex: "none", width: "100px" }}
            />
          )}
        </For>
      </div>
    );
  };
  const dispose = render(() => <Panes />, host);
  onTestFinished(dispose);
  const greatest = () => handleIn(host).getAttribute("aria-valuemax");

  await expect.poll(greatest).toBe("450");
  setShown(["one", "three"]);
  flush();
  await expect.poll(greatest).toBe("900");
  setShown(names);
  flush();
  await expect.poll(greatest).toBe("450");
  dispose();
  flush();
});

test("a mouse that drags has its pointer captured by the handle, and selects no text meanwhile", async () => {
  const { handle, container, calls } = logged({ panels: halves });
  const text = document.createElement("p");
  text.textContent = "Text that a drag would select.";
  container.append(text);
  const captured: string[] = [];
  handle().addEventListener("gotpointercapture", () => captured.push("got"));
  const selection = () => new Event("selectstart", { bubbles: true, cancelable: true });

  await userEvent.pointer([{ target: handle(), keys: "[MouseLeft>]" }, { target: text }]);
  await expect.poll(() => captured).toEqual(["got"]);
  expect(text.dispatchEvent(selection())).toBe(false);
  await userEvent.pointer([{ target: text, keys: "[/MouseLeft]" }]);
  await expect.poll(() => calls.at(-1)?.[0]).toBe("end");
  expect(text.dispatchEvent(selection())).toBe(true);
});

test("a mouse that jumps from the handle, or from what it holds, into a frame goes on dragging", async () => {
  for (const pressesChild of [false, true]) {
    const { handle, container, calls } = logged({ panels: halves });
    const child = document.createElement("span");
    child.style.cssText = "display: block; width: 10px; height: 20px";
    handle().append(child);
    const frame = document.createElement("iframe");
    frame.style.cssText = "position: absolute; left: 100px; width: 200px; height: 200px";
    container.append(frame);

    const target = pressesChild ? child : handle();
    await userEvent.pointer([{ target, keys: "[MouseLeft>]" }, { target: frame }]);
    await userEvent.pointer([{ target: frame, keys: "[/MouseLeft]" }]);
    await expect.poll(() => calls.map(([kind]) => kind)).toEqual(["start", "sizes", "end"]);
  }
});

test("a button in a handle that was pressed on its icon gets the click of a release elsewhere on the button", async () => {
  const { handle } = logged({ panels: halves });
  const button = document.createElement("button");
  button.style.cssText = "position: relative; width: 60px; height: 40px; padding: 0";
  const icon = document.createElement("span");
  icon.style.cssText = "position: absolute; left: 0; top: 0; width: 10px; height: 10px";
  button.append(icon);
  handle().append(button);
  const clicked: (EventTarget | null)[] = [];
  handle().addEventListener("click", ({ target }) => clicked.push(target));

  await userEvent.pointer([{ target: icon, keys: "[MouseLeft>]" }, { target: button }]);
  await userEvent.pointer([{ target: button, keys: "[/MouseLeft]" }]);
  await expect.poll(() => clicked).toEqual([button]);
});

test("a drag whose pressed child is replaced goes on into a frame and ends at the release there", async () => {
  const { splitter, handle, container, calls } = logged({ panels: halves });
  const grip = document.createElement("span");
  grip.style.cssText = "display: block; width: 60px; height: 40px";
  handle().append(grip);
  handle().addEventListener("pointerdown", () => grip.replaceWith(document.createElement("i")));
  const frame = document.createElement("iframe");
  frame.style.cssText = "position: absolute; left: 100px; width: 200px; height: 200px";
  container.append(frame);
  const captured: string[] = [];
  handle().addEventListener("gotpointercapture", () => captured.push("got"));

  await userEvent.pointer([{ target: grip, keys: "[MouseLeft>]" }, { target: frame }]);
  await userEvent.pointer([{ target: frame, keys: "[/MouseLeft]" }]);
  await expect.poll(() => captured).toEqual(["got"]);
  await expect.poll(() => calls.map(([kind]) => kind)).toEqual(["start", "sizes", "end"]);
  flush();
  expect(splitter.activeHandle()).toBe(-1);
});

test("a pressed child that leaves the page with its handle ends the drag at the next move, with no error", async () => {
  const { splitter, handle, container, calls } = logged({ panels: halves });
  const grip = document.createElement("span");
  grip.style.cssText = "display: block; width: 60px; height: 40px";
  const pressed = handle();
  pressed.append(grip);
  const elsewhere = document.createElement("p");
  elsewhere.style.cssText = "position: absolute; left: 100px; width: 200px; height: 200px";
  container.append(elsewhere);
  const errors = record(window, "error");

  await userEvent.pointer([{ target: grip, keys: "[MouseLeft>]" }]);
  flush();
  expect(splitter.activeHandle()).toBe(0);
  pressed.remove();
  await userEvent.pointer([{ target: elsewhere }, { target: elsewhere, coords: { x: 9, y: 9 } }]);
  await expect.poll(() => (flush(), splitter.activeHandle())).toBe(-1);
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
  await userEvent.pointer([{ keys: "[/MouseLeft]" }]);
});

test("a handle that its own press takes off the page ends the drag at the next move, with no error", async () => {
  const { splitter, handle, container, calls } = logged({ panels: halves });
  const pressed = handle();
  pressed.style.height = "40px";
  pressed.addEventListener("pointerdown", () => pressed.remove());
  const elsewhere = document.createElement("p");
  elsewhere.style.cssText = "position: absolute; left: 100px; width: 200px; height: 200px";
  container.append(elsewhere);
  const errors = record(window, "error");

  await userEvent.pointer([{ target: pressed, keys: "[MouseLeft>]" }, { target: elsewhere }]);
  await expect.poll(() => (flush(), splitter.activeHandle())).toBe(-1);
  expect(calls).toEqual([]);
  expect(errors).toEqual([]);
  await userEvent.pointer([{ keys: "[/MouseLeft]" }]);
});

test("a pressed child that is replaced leaves the pointer free while it stays inside the handle", async () => {
  const { handle } = logged({ panels: halves });
  handle().style.height = "80px";
  const grip = document.createElement("span");
  grip.style.cssText = "display: block; width: 60px; height: 40px";
  const button = document.createElement("button");
  button.style.cssText = "display: block; width: 60px; height: 40px";
  handle().append(grip, button);
  handle().addEventListener("pointerdown", () => grip.replaceWith(grip.cloneNode()));
  const captured = record(handle(), "gotpointercapture");
  const overTheButton = record(button, "pointerup");

  await userEvent.pointer([{ target: grip, keys: "[MouseLeft>]" }, { target: button }]);
  await userEvent.pointer([{ target: button, keys: "[/MouseLeft]" }]);
  await expect.poll(() => overTheButton.length).toBe(1);
  expect(captured).toEqual([]);
});

test("while an answer that the next container waits for loads, the one still on the page drags, in percentages and in pixels", async () => {
  for (const defaultSize of [30, "300px"] as const) {
    const [asked, setAsked] = createSignal(false);
    const resizing = vi.fn<(sizes: readonly SplitterPaneSize[]) => void>();
    const splitter = mount(() =>
      createSplitter({ panels: [{ defaultSize }, { defaultSize: 70 }], onSizeChange: resizing }),
    );
    const host = attached(document.createElement("div"));
    const style = { display: "flex", width: "1000px", height: "50px" };
    onTestFinished(
      render(() => {
        const answered = createMemo(() =>
          asked() ? new Promise<string>(() => undefined) : "none",
        );
        return (
          <Loading fallback="loading">
            <Show
              when={asked()}
              fallback={
                <div ref={splitter.ref} style={style}>
                  <div aria-label="handle" {...splitter.getHandleProps({ index: 0 })} />
                </div>
              }
            >
              <div ref={splitter.ref} style={style}>
                {answered()}
              </div>
            </Show>
          </Loading>
        );
      }, host),
    );
    flush();

    setAsked(true);
    flush();
    pointerAt("pointerdown", handleIn(host), 300);
    pointerAt("pointerup", document, 400);
    flush();
    expect(resizing.mock.calls).toEqual([[[defaultSize === 30 ? 40 : "400px", 60]]]);
  }
});

test("a handle or a command used while a Show takes the splitter away reads no option that goes with it, and does nothing but end the drag", async () => {
  type Setup = { readonly panels: readonly SplitterPanel[]; readonly step: number };
  const [setup, setSetup] = createSignal<Setup | null>({ panels: halves, step: 5 });
  const calls: unknown[][] = [];
  const thrown: unknown[] = [];
  const used = { times: 0 };
  const quietly = (run: () => void) => {
    try {
      run();
    } catch (error) {
      thrown.push(error);
    }
  };
  function Panes(props: Setup) {
    const splitter = createSplitter<HTMLElement>(
      tellingCalls(
        {
          panels: () => props.panels,
          step: () => props.step,
          shiftStep: () => props.step,
          dir: () => (props.step > 0 ? "ltr" : "rtl"),
          resetOnDoubleClick: () => props.step > 0,
        },
        calls,
      ),
    );
    const handle = untrack(() => splitter.getHandleProps({ index: 0 }));
    onCleanup(() => {
      used.times += 1;
      quietly(() => pointerAt("pointerup", document, 700));
      quietly(() => pointerAt("pointerdown", handleIn(host), 500));
      quietly(() => handle.onKeyDown(new KeyboardEvent("keydown", { key: "ArrowRight" })));
      quietly(() => handle.onDblClick());
      quietly(() => splitter.setSizes([10, 90]));
      quietly(() => splitter.collapse(0));
      quietly(() => splitter.expand(0));
      quietly(() => splitter.toggleCollapse(0));
      quietly(() => splitter.reset(0));
    });
    return (
      <div ref={splitter.ref} style={{ display: "flex", width: "1000px", height: "50px" }}>
        <div {...splitter.getHandleProps({ index: 0 })} />
      </div>
    );
  }
  const host = attached(document.createElement("div"));
  onTestFinished(
    render(
      () => (
        <Show when={setup()}>{(item) => <Panes panels={item().panels} step={item().step} />}</Show>
      ),
      host,
    ),
  );
  flush();
  pointerAt("pointerdown", handleIn(host), 500);
  pointerAt("pointermove", document, 600);
  await settled();

  setSetup(null);
  flush();
  await nextTask();
  expect(used.times).toBe(1);
  expect(thrown).toEqual([]);
  expect(calls).toEqual([
    ["start", 0],
    ["sizes", 60, 40],
    ["end", 0, 60, 40],
  ]);
});

test("an effect on collapsed runs once over resizes that collapse nothing", () => {
  const { splitter, handle } = logged({ panels: halves });
  const { seen } = mount(() => ({ seen: watch(splitter.collapsed) }));

  pressed(handle(), "ArrowRight");
  pressed(handle(), "ArrowRight");
  expect(splitter.sizes()).toEqual([52, 48]);
  expect(seen).toEqual([[false, false]]);
});

test("a handle outside the container takes no room from the panes", () => {
  const { splitter, container, handle, value } = logged({ panels: halves });
  container.style.width = "200px";
  const outside = box("outside");
  outside.style.width = "100px";
  mount(() => splitter.getHandleProps({ index: 1 }).ref(outside));

  pointerAt("pointerdown", handle(), 100);
  pointerAt("pointerup", document, 120);
  flush();
  expect(value()).toBe("60");
});

test("with no container on the page a pane in pixels is shown at 0, and one in percentages opens at its min", () => {
  const inPixels = mount(() =>
    createSplitter({ panels: [{ defaultSize: "200px" }, { defaultSize: 100 }] }),
  );
  const inShares = mount(() =>
    createSplitter({
      panels: [{ defaultSize: 0, min: 20, collapsible: true }, { defaultSize: 100 }],
    }),
  );
  inShares.expand(0);
  flush();

  expect(inPixels.getHandleProps({ index: 0 })["aria-valuenow"]).toBe(0);
  expect(inShares.sizes()).toEqual([20, 80]);
});

test("a size in rem counts 16 pixels where the page has no font size", async () => {
  document.documentElement.style.fontSize = "0";
  onTestFinished(() => void document.documentElement.style.removeProperty("font-size"));
  const { value } = logged({ panels: [{ defaultSize: "10rem" }, { defaultSize: 100 }] });

  await expect.poll(() => value()).toBe("160");
});

test("in pixels a key asks no function for sizes while the container is hidden", () => {
  const asked: number[] = [];
  const { container, handle } = logged({
    panels: [{ defaultSize: "200px" }, { defaultSize: 100 }],
    step: "10px",
    redistribute: ({ sizes, delta }) => {
      asked.push(delta);
      return sizes;
    },
  });
  container.style.display = "none";
  asked.length = 0;

  pressed(handle(), "ArrowRight");
  expect(asked).toEqual([]);
});

test("a splitter that an onCollapseChange takes away tells no other pane", () => {
  const told: number[] = [];
  const side = { defaultSize: 40, collapsible: true };
  const { handle } = renderedSplitter({
    panels: [side, side, { defaultSize: 20 }],
    redistribute: () => [0, 0, 100],
    onCollapseChange: (index) => {
      told.push(index);
      unmount();
    },
  });

  pressed(handle(), "ArrowRight");
  expect(told).toEqual([0]);
});

test("a press that moves nothing does not ask again for sizes that the app refused", async () => {
  const { handle, value, calls } = logged({
    panels: [{ defaultSize: "200px", min: "100px" }, { defaultSize: 100 }],
    sizes: () => ["50px", 100],
  });
  await expect.poll(() => value()).toBe("50");
  await settled();
  await settled();
  calls.length = 0;

  pointerAt("pointerdown", handle(), 100);
  pointerAt("pointerup", document, 100);
  flush();
  expect(calls).toEqual([]);
});

test("a pane in pixels that opens once its container has gone counts in the width that container had", async () => {
  const [shown, setShown] = createSignal(true);
  const host = attached(document.createElement("div"));
  const splitter = mount(() =>
    createSplitter<HTMLDivElement>({
      panels: [{ defaultSize: "200px", collapsible: true }, { defaultSize: 100 }],
    }),
  );
  onTestFinished(
    render(
      () => (
        <Show when={shown()}>
          <div ref={splitter.ref} style={{ width: "1000px", height: "10px" }} />
        </Show>
      ),
      host,
    ),
  );
  flush();
  await settled();
  await settled();
  splitter.collapse(0);
  flush();
  setShown(false);
  flush();

  splitter.expand(0);
  flush();
  expect(splitter.sizes()).toEqual(["200px", 80]);
});

test("moves of one frame ask a function for sizes once more, in the next frame", async () => {
  const asked: number[] = [];
  const { handle } = logged({
    panels: halves,
    redistribute: ({ sizes, delta }) => {
      asked.push(delta);
      return sizes;
    },
  });
  pointerAt("pointerdown", handle(), 100);
  for (const at of [110, 120, 130]) pointerAt("pointermove", document, at);
  const before = asked.length;
  await settled();
  await settled();
  pointerAt("pointercancel", document, 130);

  expect(asked.length - before).toBe(1);
});

test("a handle that takes no room and arrives later asks for no sizes that the app refused before", async () => {
  const { splitter, value, calls } = logged({
    panels: [{ defaultSize: "200px", min: "100px" }, { defaultSize: 100 }],
    sizes: () => ["50px", 100],
  });
  await expect.poll(() => value()).toBe("50");
  await settled();
  await settled();
  calls.length = 0;
  const later = box("later");
  later.style.position = "absolute";

  mount(() => splitter.getHandleProps({ index: 1 }).ref(later));
  await settled();
  expect(calls).toEqual([]);
});

test("in pixels a container whose sides differ is read again along the new axis once it has settled", async () => {
  const [orientation, setOrientation] = createSignal<"horizontal" | "vertical">("horizontal");
  const { container, handle } = logged({
    panels: [{ defaultSize: "200px" }, { defaultSize: 100 }],
    orientation,
  });
  container.style.height = "500px";
  await settled();
  await settled();
  setOrientation("vertical");
  flush();
  await expect.poll(() => handle().getAttribute("aria-valuemax")).toBe("500");
});
