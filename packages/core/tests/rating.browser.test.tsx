import { type JSX, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Rating } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const cleanups: (() => void)[] = [];

const away = () => userEvent.hover(document.body, { position: { x: 400, y: 400 } });

beforeEach(() => {
  document.body.style.minHeight = "500px";
  document.body.style.minWidth = "500px";
  return away();
});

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
  const root = () => host.querySelector(".osechi-Rating-root") as HTMLElement;
  const radio = (rating: number) =>
    host.querySelector(`input[value="${rating}"]`) as HTMLInputElement;
  const press = (stars: number) => {
    const { width, height } = root().getBoundingClientRect();
    const count = host.querySelectorAll(".osechi-Rating-symbolGroup").length;
    return userEvent.click(root(), {
      position: { x: (width * stars) / count, y: height / 2 },
    });
  };
  return {
    host,
    root,
    radio,
    press,
    filled: () => host.querySelectorAll("svg[data-filled]").length,
    chosen: () => host.querySelector<HTMLInputElement>("input:checked")?.value,
  };
}

test.each(["ltr", "rtl"] as const)(
  "a press on a part of a star asks for the rating that ends there, in a page that reads %s",
  async (dir) => {
    const asked: number[] = [];
    const { press, chosen, host } = mounted(() => (
      <div dir={dir}>
        <Rating fractions={4} onChange={(value) => asked.push(value)} />
      </div>
    ));
    const place = (stars: number) => (dir === "ltr" ? stars : 5 - stars);

    await press(place(2.3));
    await press(place(0.1));
    await press(place(4.9));

    expect(asked).toEqual([2.5, 0.25, 5]);
    expect(chosen()).toBe("5");
    expect(host.contains(document.activeElement)).toBe(true);
  },
);

test("the arrow keys show the next rating and tell the app nothing, Space and Enter ask for it, and leaving shows the rating there is", async () => {
  const asked: number[] = [];
  const view = mounted(() => (
    <>
      <Rating defaultValue={2} onChange={(value) => asked.push(value)} />
      <button type="button">After</button>
    </>
  ));
  view.radio(2).focus();

  await userEvent.keyboard("{ArrowRight}");
  await atRest();
  expect([view.filled(), view.chosen(), asked]).toEqual([3, "2", []]);
  expect(document.activeElement).toBe(view.radio(3));

  await userEvent.keyboard("{ArrowRight}{ }");
  await atRest();
  expect([view.filled(), view.chosen(), asked]).toEqual([4, "4", [4]]);

  await userEvent.keyboard("{ArrowLeft}{Enter}");
  await atRest();
  expect([view.filled(), view.chosen(), asked]).toEqual([3, "3", [4, 3]]);

  await userEvent.keyboard("{ArrowRight}");
  await userEvent.click(view.host.querySelector("button") as HTMLElement);
  await atRest();
  expect([view.filled(), view.chosen(), asked]).toEqual([3, "3", [4, 3]]);
});

test("allowClear asks for 0 at a press, Space or Enter on the rating there is, and the stars empty under the pointer", async () => {
  const asked: number[] = [];
  const view = mounted(() => (
    <Rating allowClear defaultValue={3} onChange={(value) => asked.push(value)} />
  ));

  await view.press(2.5);
  expect([view.filled(), asked]).toEqual([0, [0]]);

  await view.press(2.5);
  await userEvent.keyboard("{ }");
  expect([view.filled(), asked]).toEqual([0, [0, 3, 0]]);

  await view.press(2.5);
  await userEvent.keyboard("{Enter}");
  expect([view.filled(), asked]).toEqual([0, [0, 3, 0, 3, 0]]);
});

test("a rating its app does not take leaves the stars and the radios as they were, and a write of the app shows at once", async () => {
  const [value, setValue] = createSignal(1);
  const view = mounted(() => <Rating value={value()} />);

  await view.press(3.5);
  await away();
  await atRest();
  expect([view.filled(), view.chosen()]).toEqual([1, "1"]);

  setValue(5);
  flush();
  expect([view.filled(), view.chosen()]).toEqual([5, "5"]);
});

test("a form sends the rating under its name, and its reset brings back the first one and tells the app nothing", async () => {
  const asked: number[] = [];
  const view = mounted(() => (
    <form>
      <Rating name="tea" defaultValue={2} onChange={(value) => asked.push(value)} />
    </form>
  ));
  const form = view.host.querySelector("form") as HTMLFormElement;
  const sent = () => new FormData(form).get("tea");
  expect(sent()).toBe("2");

  await view.press(3.5);
  await atRest();
  expect(sent()).toBe("4");

  form.reset();
  await atRest();
  expect([sent(), view.filled(), asked]).toEqual(["2", 2, [4]]);
});

test("a reset that the app cancels keeps the rating", async () => {
  const view = mounted(() => (
    <form onReset={(event) => event.preventDefault()}>
      <Rating defaultValue={2} />
    </form>
  ));
  await view.press(3.5);
  await atRest();
  view.host.querySelector("form")?.reset();
  await atRest();
  expect(view.filled()).toBe(4);
});

test("a rating that is made before its form follows the reset of the form", async () => {
  const [open, setOpen] = createSignal(false);
  const view = mounted(() => {
    const rating = <Rating defaultValue={2} />;
    return (
      <Show when={open()}>
        <form>{rating}</form>
      </Show>
    );
  });
  setOpen(true);
  flush();
  await view.press(3.5);
  await atRest();
  view.host.querySelector("form")?.reset();
  await atRest();
  expect([view.filled(), view.chosen()]).toEqual([2, "2"]);
});

test("a mouse shows the stars up to it and tells each one once, and a finger that taps shows none before its rating is taken", async () => {
  const told: number[] = [];
  const view = mounted(() => <Rating onHover={(value) => told.push(value)} />);
  const enter = (rating: number, pointerType: string) => {
    view.radio(rating).dispatchEvent(new PointerEvent("pointerenter", { pointerType }));
    flush();
  };

  enter(4, "touch");
  expect([view.filled(), told]).toEqual([0, []]);

  await userEvent.hover(view.radio(2));
  await userEvent.hover(view.radio(4));
  expect([view.filled(), told]).toEqual([4, [2, 4]]);

  await away();
  expect([view.filled(), told]).toEqual([0, [2, 4, -1]]);
});

test("a disabled fieldset holds the rating as disabled does", async () => {
  const told: string[] = [];
  const view = mounted(() => (
    <fieldset disabled>
      <Rating
        defaultValue={1}
        onChange={() => told.push("change")}
        onHover={() => told.push("hover")}
      />
    </fieldset>
  ));

  await userEvent.hover(view.root());
  await userEvent.click(view.radio(4), { force: true });

  expect([view.filled(), told]).toEqual([1, []]);
});

test("the radios keep their elements and the focus when the app adds a star", () => {
  const [count, setCount] = createSignal(3);
  const view = mounted(() => <Rating count={count()} defaultValue={2} />);
  const held = view.radio(2);
  held.focus();

  setCount(5);
  flush();

  expect(view.host.querySelectorAll("input")).toHaveLength(6);
  expect(document.activeElement).toBe(held);
});

test("a press asks for its rating after an arrow key whose release was never heard", async () => {
  const asked: number[] = [];
  const view = mounted(() => <Rating defaultValue={1} onChange={(value) => asked.push(value)} />);
  view.radio(1).focus();
  view.radio(1).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));

  await view.press(4.5);

  expect([asked, view.chosen()]).toEqual([[5], "5"]);
});

test("a reset takes away the rating that an arrow key shows, also of a rating that can only be read", async () => {
  const [readOnly, setReadOnly] = createSignal(false);
  const view = mounted(() => (
    <form>
      <Rating defaultValue={2} readOnly={readOnly()} />
    </form>
  ));
  const reset = async () => {
    view.host.querySelector("form")?.reset();
    await atRest();
  };
  view.radio(2).focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(view.filled()).toBe(3);
  await reset();
  expect(view.filled(), "the shown one").toBe(2);

  await view.press(3.5);
  await atRest();
  setReadOnly(true);
  flush();
  expect(view.filled(), "read only").toBe(4);
  await reset();
  expect(view.filled(), "read only, after the reset").toBe(2);
});
