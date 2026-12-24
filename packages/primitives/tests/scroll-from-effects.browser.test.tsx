import { type JSX, render } from "@solidjs/web";
import { createEffect, createSignal, For, onCleanup, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createScroller, createScrollIntoView, createScrollSpy } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { attached, box } from "#/tests/support/dom.ts";

const rowHeight = 40;
const rowStyle = { height: `${rowHeight}px`, margin: "0" };

function shows(content: () => JSX.Element): HTMLElement {
  const container = box("");
  mount(() => onCleanup(render(content, container)));
  flush();
  return container;
}

function scrollAreaIn(container: HTMLElement): HTMLElement {
  const area = container.querySelector<HTMLElement>("[data-area]");
  if (area === null) throw new Error("the page has no scroll area");
  return area;
}

test("createScrollIntoView called from an effect scrolls to the row that the same update gave the ref to", () => {
  const [selected, setSelected] = createSignal(0);
  const area = scrollAreaIn(
    shows(() => {
      const { scrollableRef, targetRef, scrollIntoView } = createScrollIntoView({ duration: 0 });
      createEffect(selected, () => scrollIntoView(), { defer: true });
      return (
        <div ref={scrollableRef} data-area style={{ height: "200px", overflow: "auto" }}>
          <For each={Array.from({ length: 60 }, (_, index) => index)}>
            {(row) => (
              <Show when={selected() === row} fallback={<p style={rowStyle}>{row}</p>}>
                <p ref={targetRef} style={rowStyle}>
                  {row}
                </p>
              </Show>
            )}
          </For>
        </div>
      );
    }),
  );

  for (const row of [20, 30, 5]) {
    setSelected(row);
    flush();
    expect(area.scrollTop).toBe(row * rowHeight);
  }
});

test("createScrollIntoView keeps a scroll that an effect starts in the element that the same update gave the ref to", () => {
  const [other, setOther] = createSignal(false);
  const hook = { scrolling: () => false };
  shows(() => {
    const { scrollableRef, targetRef, scrollIntoView, scrolling } = createScrollIntoView();
    hook.scrolling = scrolling;
    createEffect(other, () => scrollIntoView(), { defer: true });
    const content = () => <p ref={targetRef} style={{ margin: "900px 0" }} />;
    return (
      <Show
        when={other()}
        fallback={
          <div ref={scrollableRef} style={{ height: "200px", overflow: "auto" }}>
            {content()}
          </div>
        }
      >
        <section ref={scrollableRef} style={{ height: "200px", overflow: "auto" }}>
          {content()}
        </section>
      </Show>
    );
  });

  setOther(true);
  flush();
  flush();
  expect(hook.scrolling()).toBe(true);
});

test("the scroll hooks take a signal in each option they read from an effect, and Solid reports nothing", () => {
  const [size] = createSignal(0);
  const [axis] = createSignal<"x" | "y">("y");
  const [isList] = createSignal(false);
  const [amount] = createSignal(70);
  const [upper] = createSignal(true);
  const [finished, setFinished] = createSignal(0);
  const asked: unknown[] = [];
  const [heading, strip] = [document.createElement("h5"), box("")];
  heading.textContent = "prices";
  attached(heading);
  strip.scrollBy = ((options: unknown) => asked.push(options)) as HTMLElement["scrollBy"];
  const spy = mount(() => {
    const spied = createScrollSpy({
      selector: "h5",
      getValue: (element) => (upper() ? element.textContent.toUpperCase() : element.textContent),
      getDepth: () => size() + 1,
    });
    const into = createScrollIntoView({
      duration: size,
      offset: size,
      axis,
      isList,
      easing: (progress) => progress + size(),
      onScrollFinish: () => setFinished((count) => count + 1 + size()),
    });
    const scroller = createScroller({ scrollAmount: amount });
    into.targetRef(heading);
    scroller.ref(strip);
    createEffect(
      () => undefined,
      () => {
        into.scrollIntoView();
        scroller.scrollEnd();
        spied.reinitialize();
      },
    );
    return spied;
  });

  expect(finished()).toBe(1);
  expect(asked).toEqual([{ left: 70, behavior: "smooth" }]);
  expect(spy.data().map(({ depth, value }) => [depth, value])).toEqual([[1, "PRICES"]]);
});
