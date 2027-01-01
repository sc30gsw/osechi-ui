import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, Errored, flush, Loading, Show } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { SegmentedControl } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const times = ["Morning", "Noon", "Evening"];
const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const all = (part: keyof typeof SegmentedControl.classes) => [
    ...host.querySelectorAll<HTMLElement>(`.${SegmentedControl.classes[part]}`),
  ];
  const labelOf = (text: string) => {
    const found = all("label").find((label) => label.textContent === text);
    if (found === undefined) throw new Error(`No segment reads ${text}.`);
    return found;
  };
  const placeOf = (element: Element | undefined) => {
    const { left, top, width, height } = (element as Element).getBoundingClientRect();
    return [left, top, width, height].map(Math.round);
  };
  return {
    host,
    all,
    labelOf,
    press: (text: string) => userEvent.click(labelOf(text)),
    radio: (value: string) => host.querySelector(`input[value="${value}"]`) as HTMLInputElement,
    form: () => host.querySelector("form") as HTMLFormElement,
    chosen: () => host.querySelector<HTMLInputElement>("input:checked")?.value,
    markLiesOver: (text: string) =>
      expect(placeOf(all("indicator")[0])).toEqual(placeOf(labelOf(text))),
  };
}

test.each(["ltr", "rtl"] as const)(
  "in a page that reads %s, Tab reaches the chosen segment alone, an arrow key asks for the next one that is not disabled, and the mark follows",
  async (dir) => {
    const asked: string[] = [];
    const view = mounted(() => (
      <div dir={dir}>
        <button type="button">Before</button>
        <SegmentedControl
          aria-label="Time"
          data={["Morning", { value: "Noon", label: "Noon", disabled: true }, "Evening"]}
          transitionDuration={0}
          onChange={(value) => asked.push(value)}
        />
        <button type="button">After</button>
      </div>
    ));
    view.host.querySelector("button")?.focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(view.radio("Morning"));

    await userEvent.keyboard("{ArrowDown}");
    await atRest();
    expect([asked, view.chosen()]).toEqual([["Evening"], "Evening"]);
    view.markLiesOver("Evening");

    await userEvent.keyboard("{ArrowUp}");
    await atRest();
    expect(asked).toEqual(["Evening", "Morning"]);
    view.markLiesOver("Morning");
    expect(document.activeElement).toBe(view.radio("Morning"));
  },
);

test("a press moves the mark, which then lies over the segment, also once the text of a segment grows", async () => {
  const [noon, setNoon] = createSignal("Noon");
  const view = mounted(() => (
    <SegmentedControl
      aria-label="Time"
      data={["Morning", { value: "Noon", label: <b>{noon()}</b> }, "Evening"]}
      transitionDuration={0}
    />
  ));
  view.markLiesOver("Morning");
  await view.press("Evening");
  await atRest();
  view.markLiesOver("Evening");

  setNoon("The middle of the day");
  flush();
  await atRest();
  view.markLiesOver("Evening");
});

test("a value its app does not take leaves the segment as it was, and a write of the app shows at once", async () => {
  const [value, setValue] = createSignal("Morning");
  const view = mounted(() => (
    <SegmentedControl aria-label="Time" data={times} value={value()} transitionDuration={0} />
  ));
  await view.press("Evening");
  await atRest();
  expect(view.chosen()).toBe("Morning");
  view.markLiesOver("Morning");

  setValue("Noon");
  flush();
  await atRest();
  expect(view.chosen()).toBe("Noon");
  view.markLiesOver("Noon");
});

test("the arrow keys of a control that can only be read ask for nothing and leave its value", async () => {
  const asked: string[] = [];
  const view = mounted(() => (
    <SegmentedControl
      aria-label="Time"
      data={times}
      readOnly
      onChange={(value) => asked.push(value)}
    />
  ));
  view.radio("Morning").focus();
  await userEvent.keyboard("{ArrowRight}");
  await atRest();
  expect([view.chosen(), asked]).toEqual(["Morning", []]);
});

test("a form sends the value as text under its name, and its reset brings back the first one and tells the app nothing", async () => {
  const asked: number[] = [];
  const view = mounted(() => (
    <form>
      <SegmentedControl
        aria-label="Guests"
        name="guests"
        data={[1, 2, 4]}
        defaultValue={2}
        onChange={(value) => asked.push(value)}
      />
    </form>
  ));
  const sent = () => new FormData(view.form()).get("guests");
  expect(sent()).toBe("2");
  await view.press("4");
  await atRest();
  expect([sent(), asked]).toEqual(["4", [4]]);

  view.form().reset();
  await atRest();
  expect([sent(), view.chosen(), asked]).toEqual(["2", "2", [4]]);
});

test("a reset that the app cancels keeps the segment", async () => {
  const view = mounted(() => (
    <form onReset={(event) => event.preventDefault()}>
      <SegmentedControl aria-label="Time" data={times} />
    </form>
  ));
  await view.press("Noon");
  view.form().reset();
  await atRest();
  expect(view.chosen()).toBe("Noon");
});

test("a control that is made before its form follows the reset of the form", async () => {
  const [open, setOpen] = createSignal(false);
  const view = mounted(() => {
    const control = <SegmentedControl aria-label="Time" data={times} />;
    return (
      <Show when={open()}>
        <form>{control}</form>
      </Show>
    );
  });
  setOpen(true);
  flush();
  await view.press("Noon");
  view.form().reset();
  await atRest();
  expect(view.chosen()).toBe("Morning");
});

test("a disabled fieldset holds the control and dims it as disabled does", async () => {
  const asked: string[] = [];
  const view = mounted(() => (
    <fieldset disabled>
      <SegmentedControl aria-label="Time" data={times} onChange={(value) => asked.push(value)} />
    </fieldset>
  ));
  await userEvent.click(view.labelOf("Noon"), { force: true });
  expect([view.chosen(), asked]).toEqual(["Morning", []]);
  const opacities = [view.all("root")[0], view.labelOf("Noon")].map(
    (element) => getComputedStyle(element as Element).opacity,
  );
  expect(opacities).toEqual(["0.5", "1"]);
});

test("the segments keep their elements, their value and the focus when the app gives other data", async () => {
  const [data, setData] = createSignal(times);
  const view = mounted(() => (
    <SegmentedControl aria-label="Time" data={data()} transitionDuration={0} />
  ));
  await view.press("Noon");
  const held = view.radio("Noon");
  held.focus();

  setData(["Night", "Noon", "Morning"]);
  flush();
  await atRest();

  expect(view.all("label").map((label) => label.textContent)).toEqual(["Night", "Noon", "Morning"]);
  expect(document.activeElement).toBe(held);
  expect(view.chosen()).toBe("Noon");
  view.markLiesOver("Noon");

  setData(["Night", "Morning"]);
  flush();
  await atRest();
  expect(view.chosen(), "its segment is gone").toBeUndefined();
  expect(view.all("indicator").map((mark) => getComputedStyle(mark).visibility)).toEqual([
    "hidden",
  ]);
});

test("the mark finds its segment when the first data comes late, and when all data goes and comes back", async () => {
  const [data, setData] = createSignal<string[]>([]);
  const view = mounted(() => (
    <>
      <p>Above</p>
      <form>
        <SegmentedControl aria-label="Time" data={data()} value="Noon" transitionDuration={0} />
        <SegmentedControl aria-label="Free" data={data()} />
      </form>
    </>
  ));
  const freelyChosen = () =>
    view.host.querySelector<HTMLInputElement>('[aria-label="Free"] input:checked')?.value;
  const give = async (next: string[]) => {
    setData(next);
    flush();
    await atRest();
  };
  await give(times);
  view.markLiesOver("Noon");
  expect(freelyChosen()).toBe("Morning");

  await give([]);
  expect(view.all("root")).toHaveLength(0);
  view.host.querySelector("p")?.remove();
  await give(times);
  view.markLiesOver("Noon");

  view.form().reset();
  await atRest();
  expect(freelyChosen()).toBe("Morning");
});

test("a control in a shadow root whose first data comes late follows the reset of its form", async () => {
  const [data, setData] = createSignal<string[]>([]);
  const host = document.body.appendChild(document.createElement("div"));
  const shadow = host.attachShadow({ mode: "open" });
  const dispose = render(
    () => (
      <form>
        <SegmentedControl aria-label="Time" data={data()} />
      </form>
    ),
    shadow,
  );
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  setData(times);
  flush();
  shadow.querySelector<HTMLInputElement>('input[value="Evening"]')?.click();
  await atRest();
  shadow.querySelector("form")?.reset();
  await atRest();
  expect(shadow.querySelector("[data-active] > input:checked")?.getAttribute("value")).toBe(
    "Morning",
  );
});

test("data that is still on its way suspends the control, which then starts at its first segment", async () => {
  const arrived = Promise.withResolvers<string[]>();
  const view = mounted(() => {
    const data = createMemo(() => arrived.promise);
    return (
      <Errored fallback="It failed">
        <Loading fallback="Not yet">
          <SegmentedControl aria-label="Time" data={data()} transitionDuration={0} />
        </Loading>
      </Errored>
    );
  });
  expect(view.host.textContent).toBe("Not yet");

  arrived.resolve(times);
  await expect.poll(() => view.chosen()).toBe("Morning");
  await atRest();
  view.markLiesOver("Morning");
});

test("a narrow page keeps the control within its width, and an arrow key or a press brings the whole of its segment into view", async () => {
  const view = mounted(() => (
    <div style={{ width: "160px" }}>
      <SegmentedControl
        aria-label="Season"
        data={["Spring", "Summer", "Autumn", "Winter"]}
        transitionDuration={0}
      />
    </div>
  ));
  const [root] = view.all("root") as [HTMLElement];
  const isWhole = (text: string) => {
    const [inside, segment] = [root, view.labelOf(text)].map((each) =>
      each.getBoundingClientRect(),
    ) as [DOMRect, DOMRect];
    return segment.left >= inside.left && segment.right <= inside.right;
  };
  expect(root.getBoundingClientRect().width).toBe(160);
  expect(isWhole("Summer")).toBe(false);

  await userEvent.click(view.labelOf("Summer"), { position: { x: 5, y: 16 } });
  await expect.poll(() => isWhole("Summer")).toBe(true);

  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await expect.poll(() => isWhole("Winter")).toBe(true);
  expect(view.chosen()).toBe("Winter");
  view.markLiesOver("Winter");
});

test("two controls without a name keep a value each", async () => {
  const view = mounted(() => (
    <>
      <SegmentedControl aria-label="One" data={["a", "b"]} />
      <SegmentedControl aria-label="Two" data={["c", "d"]} />
    </>
  ));
  await view.press("b");
  await view.press("d");
  await atRest();
  expect([view.radio("b").checked, view.radio("d").checked]).toEqual([true, true]);
});
