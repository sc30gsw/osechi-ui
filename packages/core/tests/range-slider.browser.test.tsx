import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { DirectionProvider, Input, RangeSlider } =
  (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  host.style.width = "200px";
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const [lower, upper] = host.querySelectorAll<HTMLElement>('[role="slider"]');
  const track = host.querySelector<HTMLElement>(".osechi-RangeSlider-trackContainer");
  if (!lower || !upper || !track) throw new Error("The slider is not on the page.");
  track.style.height = "1rem";
  const send = (type: string, on: Element, share: number) => {
    const { left, width } = track.getBoundingClientRect();
    const place = { clientX: left + width * share, clientY: 0 };
    on.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, ...place }));
  };
  const settled = async () => {
    await nextFrame();
    flush();
  };
  const mouse = async (type: string, on: Element, share: number) => {
    send(type, on, share);
    await settled();
  };
  return {
    host,
    lower,
    upper,
    now: () => [lower, upper].map((thumb) => Number(thumb.getAttribute("aria-valuenow"))),
    press: (share: number, on: Element = track) => mouse("mousedown", on, share),
    move: (share: number) => mouse("mousemove", document.body, share),
    release: () => mouse("mouseup", document.body, 0),
    flick: async (from: number, to: number, on: Element) => {
      send("mousedown", on, from);
      send("mousemove", document.body, to);
      send("mouseup", document.body, to);
      await settled();
    },
  };
}

function heardFrom() {
  const calls: string[] = [];
  return {
    calls,
    onChange: (value: [number, number]) => void calls.push(`change ${value.join(" to ")}`),
    onChangeEnd: (value: [number, number]) => void calls.push(`end ${value.join(" to ")}`),
  };
}

test("a drag keeps the thumb it took, pushes the other one along and ends once", async () => {
  const { calls, ...handlers } = heardFrom();
  const { press, move, release } = mounted(() => (
    <RangeSlider defaultValue={[20, 60]} {...handlers} />
  ));
  await press(0.3);
  await move(0.8);
  await move(0.8);
  await move(1);
  await release();
  expect(calls).toEqual([
    "change 30 to 60",
    "change 80 to 90",
    "change 90 to 100",
    "end 90 to 100",
  ]);
});

test("a press on a thumb takes it, also where the other one is nearer to the pointer", async () => {
  const { press, release, upper, now } = mounted(() => (
    <RangeSlider defaultValue={[20, 60]} pushOnOverlap={false} />
  ));
  await press(0.35, upper);
  await release();
  expect(now()).toEqual([20, 35]);
});

test.each([
  [0.3, [30, 50]],
  [0.7, [50, 70]],
] as const)(
  "from a value both thumbs share, a drag to %d takes the thumb on that side",
  async (share, pair) => {
    const { calls, ...handlers } = heardFrom();
    const { press, move, release, upper, now } = mounted(() => (
      <RangeSlider defaultValue={[50, 50]} minRange={0} pushOnOverlap={false} {...handlers} />
    ));
    await press(0.5, upper);
    expect([now(), calls]).toEqual([[50, 50], []]);
    await move(share);
    await release();
    expect([now(), calls]).toEqual([
      pair,
      [`change ${pair.join(" to ")}`, `end ${pair.join(" to ")}`],
    ]);
  },
);

test.each([
  [0.48, 0.7, [50, 70]],
  [0.52, 0.3, [30, 50]],
] as const)(
  "a thumb both share a value with, pressed beside its middle at %d, goes the way of the drag",
  async (pressed, to, pair) => {
    const { press, move, release, upper, now } = mounted(() => (
      <RangeSlider defaultValue={[50, 50]} minRange={0} />
    ));
    await press(pressed, upper);
    await move(to);
    await release();
    expect(now()).toEqual(pair);
  },
);

test.each([
  ["ltr", 0.3, [30, 50]],
  ["ltr", 0.7, [50, 70]],
  ["rtl", 0.3, [50, 70]],
  ["rtl", 0.7, [30, 50]],
] as const)(
  "a %s drag to %d that ends before the next frame moves a thumb off a value both share",
  async (direction, to, pair) => {
    const { flick, upper, now } = mounted(() => (
      <DirectionProvider initialDirection={direction} detectDirection={false}>
        <div dir={direction}>
          <RangeSlider defaultValue={[50, 50]} minRange={0} />
        </div>
      </DirectionProvider>
    ));
    await flick(0.5, to, upper);
    expect(now()).toEqual(pair);
  },
);

test("between marks, a press takes the thumb nearest to the pointer", async () => {
  const marks = [0, 10, 30, 100].map((value) => ({ value }));
  const { press, release, now } = mounted(() => (
    <RangeSlider defaultValue={[0, 30]} marks={marks} restrictToMarks />
  ));
  await press(0.19);
  await release();
  expect(now()).toEqual([0, 10]);
});

test("a second finger on the other thumb does not change the one that is dragged", async () => {
  const { move, press, release, lower, upper, now } = mounted(() => (
    <RangeSlider defaultValue={[20, 60]} />
  ));
  await press(0.2, lower);
  await press(0.2, upper);
  await move(0.25);
  await release();
  expect(now()).toEqual([25, 60]);
});

test("a press on the other thumb in the moment of a release takes that thumb", async () => {
  const { move, press, release, lower, upper, now } = mounted(() => (
    <RangeSlider defaultValue={[20, 60]} />
  ));
  await press(0.6, upper);
  void release();
  await press(0.2, lower);
  await move(0.25);
  await release();
  expect(now()).toEqual([25, 60]);
});

test("a tabindex of the app stays on the root", () => {
  const { host } = mounted(() => <RangeSlider tabindex={0} />);
  expect(host.firstElementChild?.getAttribute("tabindex")).toBe("0");
});

test("each element of an array of thumbChildren is made once and stands in its thumb", () => {
  let made = 0;
  const Letter = (props: { of: string }) => {
    made += 1;
    return <b>{props.of}</b>;
  };
  const { lower, upper } = mounted(() => (
    <RangeSlider label={null} thumbChildren={[<Letter of="A" />, <Letter of="B" />]} />
  ));
  expect([lower.textContent, upper.textContent, made]).toEqual(["A", "B", 2]);
});

test("the values an app refuses stay, and the app is asked again", async () => {
  const { calls, ...handlers } = heardFrom();
  const { lower, now } = mounted(() => <RangeSlider value={[20, 60]} {...handlers} />);
  lower.focus();
  await userEvent.keyboard("{ArrowRight}{ArrowRight}");
  expect([now(), calls]).toEqual([
    [20, 60],
    ["change 21 to 60", "end 21 to 60", "change 21 to 60", "end 21 to 60"],
  ]);
});

test("an app that takes each pair keeps up with the keys", async () => {
  const [pair, setPair] = createSignal<[number, number]>([20, 60]);
  const { upper, now } = mounted(() => (
    <RangeSlider value={pair()} onChange={(next) => setPair(next)} />
  ));
  upper.focus();
  await userEvent.keyboard("{ArrowRight}{PageUp}");
  expect(now()).toEqual([20, 71]);
});

test("Tab reaches the lower thumb, then the upper one, and a key moves the one with the focus", async () => {
  const { lower, upper, now } = mounted(() => <RangeSlider defaultValue={[20, 60]} />);
  await userEvent.tab();
  expect(document.activeElement).toBe(lower);
  await userEvent.keyboard("{ArrowUp}");
  await userEvent.tab();
  expect(document.activeElement).toBe(upper);
  await userEvent.keyboard("{ArrowDown}");
  expect(now()).toEqual([21, 59]);
});

test("a key after a press on the track moves the thumb the press took", async () => {
  const { press, release, upper, now } = mounted(() => <RangeSlider defaultValue={[20, 60]} />);
  await press(0.8);
  await release();
  await userEvent.keyboard("{ArrowRight}");
  expect([now(), document.activeElement]).toEqual([[20, 81], upper]);
});

test("from right to left, the lower value is on the right", async () => {
  const { press, release, lower, now } = mounted(() => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      <div dir="rtl">
        <RangeSlider defaultValue={[20, 60]} />
      </div>
    </DirectionProvider>
  ));
  await press(0.9);
  await release();
  lower.focus();
  await userEvent.keyboard("{ArrowLeft}");
  expect(now()).toEqual([11, 60]);
});

test("a disabled slider takes no press, no key and no Tab, alone or in a disabled fieldset", async () => {
  const { calls, ...handlers } = heardFrom();
  for (const view of [
    () => <RangeSlider disabled {...handlers} />,
    () => (
      <fieldset disabled>
        <RangeSlider {...handlers} />
      </fieldset>
    ),
  ]) {
    const { press, release, upper } = mounted(view);
    await press(0.5);
    await release();
    upper.dispatchEvent(new KeyboardEvent("keydown", { key: "Home", bubbles: true }));
  }
  expect(calls).toEqual([]);
});

test("the label of an Input.Wrapper names both thumbs, and a name of their own comes first", () => {
  const { lower, upper } = mounted(() => (
    <Input.Wrapper label="Price" description="Per night">
      <RangeSlider thumbToLabel="Highest price" />
    </Input.Wrapper>
  ));
  const textOf = (thumb: HTMLElement, attribute: string) =>
    document.getElementById(thumb.getAttribute(attribute) ?? "")?.textContent;
  expect(textOf(lower, "aria-labelledby")).toBe("Price");
  expect(upper.getAttribute("aria-label")).toBe("Highest price");
  expect([lower, upper].map((thumb) => textOf(thumb, "aria-describedby"))).toEqual([
    "Per night",
    "Per night",
  ]);
  expect(lower.id).not.toBe(upper.id);
});
