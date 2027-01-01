import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { MaskInput } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const phone = "(999) 999-9999";

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return { host, input: () => host.querySelector("input") as HTMLInputElement };
}

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

test("typing fills the slots and gives the app the characters alone, the text, and the last slot once", async () => {
  const given: string[] = [];
  const texts: string[] = [];
  const completed: string[] = [];
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Phone"
      mask="999-99"
      onChange={(raw) => given.push(raw)}
      onChangeRaw={(raw, text) => texts.push(`${raw} ${text}`)}
      onComplete={(text, raw) => completed.push(`${text} ${raw}`)}
    />
  ));
  expect(input().value).toBe("");
  await userEvent.click(input());
  expect(input().value).toBe("___-__");
  await userEvent.keyboard("1x2345");
  expect(input().value).toBe("123-45");
  expect(given).toEqual(["1", "12", "123", "1234", "12345"]);
  expect(texts.at(-2)).toBe("1234 123-4_");
  expect(completed).toEqual(["123-45 12345"]);
});

test("a value is written in its mask at the start and at each change of the app, which hears nothing", () => {
  const given: string[] = [];
  const [value, setValue] = createSignal("1234567890");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Phone"
      mask={phone}
      value={value()}
      onChange={(raw) => given.push(raw)}
    />
  ));
  expect(input().value).toBe("(123) 456-7890");
  setValue("55");
  flush();
  expect(input().value).toBe("(55");
  setValue("");
  flush();
  expect(input().value).toBe("");
  expect(given).toEqual([]);
});

test("an app that refuses a character keeps the text, and one that changes it shows its own", async () => {
  const [value, setValue] = createSignal("12");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Code"
      mask="9999"
      value={value()}
      onChange={(raw) => {
        if (raw.endsWith("7")) setValue(`${raw}7`);
      }}
    />
  ));
  await userEvent.click(input());
  await userEvent.keyboard("3");
  await expect.poll(() => input().value).toBe("12__");
  await userEvent.keyboard("7");
  await expect.poll(() => input().value).toBe("1277");
});

test("a value that still loads leaves the field as it was until it is there", async () => {
  const answer = Promise.withResolvers<string>();
  const [asked, setAsked] = createSignal("12");
  const { input } = mounted(() => {
    const value = createMemo(() => (asked() === "12" ? "12" : answer.promise));
    return (
      <Loading fallback="Loading">
        <MaskInput
          aria-label="Code"
          mask="9999"
          value={value()}
          onChange={(next) => setAsked(next)}
        />
      </Loading>
    );
  });
  await userEvent.click(input());
  await userEvent.keyboard("3");
  await nextTask();
  expect(input().value).toBe("12__");
  answer.resolve("123");
  await expect.poll(() => input().value).toBe("123_");
});

test("a reset of the form brings defaultValue back, and resetRef clears the field", async () => {
  let clear = () => {};
  const given: string[] = [];
  const { host, input } = mounted(() => (
    <form>
      <MaskInput
        aria-label="Phone"
        mask={phone}
        defaultValue="123"
        onChange={(raw) => given.push(raw)}
        resetRef={(reset) => {
          clear = reset;
        }}
      />
    </form>
  ));
  expect(input().value).toBe("(123) ");
  await userEvent.click(input());
  await userEvent.keyboard("4");
  host.querySelector("form")?.reset();
  await nextTask();
  expect(input().value).toBe("(123) ___-____");
  expect(given).toEqual(["1234"]);
  clear();
  flush();
  expect(input().value).toBe("(___) ___-____");
  expect(given).toEqual(["1234", ""]);
});

test("another mask writes the value again", () => {
  const [mask, setMask] = createSignal("9999-9999");
  const { input } = mounted(() => (
    <MaskInput aria-label="Card" mask={mask()} defaultValue="12345678" />
  ));
  expect(input().value).toBe("1234-5678");
  setMask("99-99-99-99");
  flush();
  expect(input().value).toBe("12-34-56-78");
});

test("a reset that the app cancels keeps the text", async () => {
  const { host, input } = mounted(() => (
    <form onReset={(event) => event.preventDefault()}>
      <MaskInput aria-label="Phone" mask={phone} defaultValue="123" />
    </form>
  ));
  await userEvent.click(input());
  await userEvent.keyboard("4");
  host.querySelector("form")?.reset();
  await nextTask();
  expect(input().value).toBe("(123) 4__-____");
});

test("a reset of a form in a shadow root is followed by the next edit", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  const dispose = render(
    () => (
      <form>
        <MaskInput aria-label="Phone" mask={phone} defaultValue="123" />
      </form>
    ),
    root,
  );
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const input = root.querySelector("input") as HTMLInputElement;
  input.focus();
  await userEvent.keyboard("4");
  expect(input.value).toBe("(123) 4__-____");
  root.querySelector("form")?.reset();
  await nextTask();
  await userEvent.keyboard("5");
  expect(input.value).toBe("(123) 5__-____");
});

test("an app that rewrites an edit in the middle leaves the caret after it", async () => {
  const [value, setValue] = createSignal("ABEF");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Code"
      mask="******"
      value={value()}
      onChange={(raw) => setValue(raw.toUpperCase())}
    />
  ));
  input().focus();
  await new Promise(requestAnimationFrame);
  input().setSelectionRange(2, 2);
  await userEvent.keyboard("c");
  await expect.poll(() => input().value).toBe("ABCEF_");
  expect(input().selectionStart).toBe(3);
  await userEvent.keyboard("d");
  await expect.poll(() => input().value).toBe("ABCDEF");
  setValue("UVWXYZ");
  flush();
  expect(input().selectionStart).toBe(6);
});

test("an app that stores the text of each input event is given the characters after it", () => {
  const [value, setValue] = createSignal("234");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Phone"
      mask="+1 (999) 999-9999"
      value={value()}
      onChange={(raw) => setValue(raw)}
      onInput={(event) => setValue(event.currentTarget.value)}
    />
  ));
  input().focus();
  input().setSelectionRange(6, 7);
  document.execCommand("delete");
  flush();
  expect(value()).toBe("23");
  expect(input().value).toBe("+1 (23_) ___-____");
  document.execCommand("insertText", false, "x");
  flush();
  expect(value()).toBe("23");
  expect(input().value).toBe("+1 (23_) ___-____");
});

test("a defaultValue whose characters also fit the plain ones of the mask is written once", () => {
  const { host } = mounted(() => (
    <>
      <MaskInput aria-label="Phone" mask="0999999999" defaultValue="90" />
      <MaskInput aria-label="Id" mask="ID****" defaultValue="ab" />
    </>
  ));
  expect([...host.querySelectorAll("input")].map(({ value }) => value)).toEqual(["090", "IDab"]);
});

test("a defaultValue that still loads is written when it is there", async () => {
  const answer = Promise.withResolvers<string>();
  const { host, input } = mounted(() => {
    const value = createMemo(() => answer.promise);
    return (
      <Loading fallback="Loading">
        <MaskInput aria-label="Code" mask="9-999" defaultValue={value()} />
      </Loading>
    );
  });
  expect(host.textContent).toBe("Loading");
  answer.resolve("123");
  await expect.poll(() => input()?.value).toBe("1-23");
});

test("an app that adds a character to an edit has the caret at the end", async () => {
  const [value, setValue] = createSignal("");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Date"
      mask="99/99"
      value={value()}
      onChange={(raw) => setValue(raw === "9" ? "09" : raw)}
    />
  ));
  await userEvent.click(input());
  await userEvent.keyboard("9");
  await expect.poll(() => input().value).toBe("09/__");
  await userEvent.keyboard("1");
  await expect.poll(() => value()).toBe("091");
});

test("a value of the app that equals the text of an earlier input event is written", async () => {
  const [value, setValue] = createSignal("");
  const { input } = mounted(() => (
    <MaskInput
      aria-label="Postcode"
      mask="99999"
      value={value()}
      onChange={(raw) => setValue(raw)}
    />
  ));
  input().focus();
  document.execCommand("insertText", false, "12345");
  await nextTask();
  expect(value()).toBe("12345");
  setValue("99999");
  flush();
  setValue("12345");
  flush();
  expect([value(), input().value]).toEqual(["12345", "12345"]);
});

test("a field that is made before its form follows the reset of the form", async () => {
  const [open, setOpen] = createSignal(false);
  const { host, input } = mounted(() => {
    const field = <MaskInput aria-label="Phone" mask={phone} defaultValue="123" />;
    return (
      <Show when={open()}>
        <form>{field}</form>
      </Show>
    );
  });
  setOpen(true);
  flush();
  await userEvent.click(input());
  await userEvent.keyboard("4");
  host.querySelector("form")?.reset();
  await nextTask();
  await userEvent.keyboard("5");
  expect(input().value).toBe("(123) 5__-____");
});
