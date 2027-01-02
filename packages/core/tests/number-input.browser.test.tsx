import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeAll, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Input, NumberInput } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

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
  const input = () => host.querySelector("input") as HTMLInputElement;
  return {
    host,
    input,
    control: (direction: "up" | "down") =>
      host.querySelector(`[data-direction="${direction}"]`) as HTMLButtonElement,
    field: () => {
      const { value, selectionStart: at } = input();
      return `${value.slice(0, at ?? 0)}|${value.slice(at ?? 0)}`;
    },
  };
}

const alone = (props: Library.NumberInputProps = {}) =>
  mounted(() => <NumberInput aria-label="Price" {...props} />);

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

test("typing groups the digits, keeps the caret beside the typed digit and gives the app numbers", async () => {
  const given: unknown[] = [];
  const { input, field } = alone({
    thousandSeparator: true,
    prefix: "$",
    onChange: (value) => given.push(value),
  });
  await userEvent.click(input());
  await userEvent.keyboard("1234.50");
  expect(field()).toBe("$1,234.50|");
  expect(given).toEqual([1, 12, 123, 1234, "1234.", 1234.5, "1234.50"]);
  input().setSelectionRange(2, 2);
  await userEvent.keyboard("9");
  expect(field()).toBe("$19|,234.50");
  await userEvent.keyboard("{Delete}{Backspace}{Backspace}");
  expect(field()).toBe("$|34.50");
  await userEvent.tab();
  expect(input().value).toBe("$34.5");
  expect(given.at(-1)).toBe(34.5);
});

test("the caret stays out of the prefix and the suffix", async () => {
  const { input, field } = alone({ prefix: "$", suffix: " each", defaultValue: 5 });
  await userEvent.click(input());
  await userEvent.keyboard("{Home}");
  await expect.poll(field).toBe("$|5 each");
  await userEvent.keyboard("{End}");
  await expect.poll(field).toBe("$5| each");
  await userEvent.keyboard("6");
  expect(field()).toBe("$56| each");
});

test("the keys step by step, largeStep and smallStep, and stop at the bounds", async () => {
  const reached: string[] = [];
  const { input, field } = alone({
    defaultValue: 5,
    min: 0,
    max: 20,
    smallStep: 0.1,
    onMinReached: () => reached.push("min"),
    onMaxReached: () => reached.push("max"),
  });
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowUp}{Alt>}{ArrowUp}{/Alt}");
  expect(input().value).toBe("6.1");
  await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
  expect(input().value).toBe("16.1");
  await userEvent.keyboard("{PageUp}");
  expect([input().value, reached.join()]).toEqual(["20", "max"]);
  await expect.poll(field).toBe("20|");
  await userEvent.keyboard("{PageDown}{PageDown}{ArrowDown}");
  expect([input().value, reached.join()]).toEqual(["0", "max,min"]);
});

test("a text that the user selects right after a step stays selected", async () => {
  const { input } = alone({ defaultValue: 5 });
  await userEvent.click(input());
  input().dispatchEvent(
    new KeyboardEvent("keydown", { key: "ArrowUp", bubbles: true, cancelable: true }),
  );
  await expect.poll(() => input().value, { interval: 0 }).toBe("6");
  input().select();
  await nextTask();
  expect([input().selectionStart, input().selectionEnd]).toEqual([0, 1]);
});

test("a press of a control steps once, a held one repeats, and it is off at its bound", async () => {
  const { input, control } = alone({ max: 4, stepHoldDelay: 30, stepHoldInterval: 10 });
  await userEvent.click(control("up"));
  expect(input().value).toBe("0");
  expect(document.activeElement, "a mouse gives the field the focus").toBe(input());
  control("up").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
  await expect.poll(() => input().value).toBe("4");
  expect(control("up").disabled).toBe(true);
  expect(control("down").disabled).toBe(false);
});

test("a finger on a control steps and leaves the focus where it is, so that no keyboard opens", () => {
  const { input, control } = alone({ defaultValue: 1 });
  control("up").dispatchEvent(
    new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerType: "touch" }),
  );
  flush();
  expect(input().value).toBe("2");
  expect(document.activeElement).not.toBe(input());
});

test("an app that refuses an edit or a step keeps its number on the page", async () => {
  const asked: unknown[] = [];
  const { input, control } = alone({ value: 5, onChange: (value) => asked.push(value) });
  await userEvent.click(input());
  await userEvent.keyboard("{End}1");
  await nextTask();
  expect(input().value).toBe("5");
  await userEvent.keyboard("2");
  await nextTask();
  expect(input().value).toBe("5");
  await userEvent.click(control("up"));
  await nextTask();
  expect(input().value).toBe("5");
  expect(asked).toEqual([51, 52, 6]);
});

test("an app that rounds what the user types shows its own number", async () => {
  const { input } = mounted(() => {
    const [value, setValue] = createSignal<number | string>("");
    return (
      <NumberInput
        aria-label="Price"
        value={value()}
        onChange={(next: number | string) => setValue(Math.min(Number(next), 50))}
      />
    );
  });
  await userEvent.click(input());
  await userEvent.keyboard("99");
  await nextTask();
  expect(input().value).toBe("50");
});

test("an app that answers later gets the edit, and its answer is shown", async () => {
  const answers: (() => void)[] = [];
  const { input } = mounted(() => {
    const [held, setHeld] = createSignal<number | string>(1);
    const value = createMemo(async () => {
      const next = held();
      const { promise, resolve } = Promise.withResolvers<void>();
      answers.push(resolve);
      await promise;
      return next;
    });
    return (
      <Loading>
        <NumberInput
          aria-label="Price"
          value={value()}
          onChange={(next: number | string) => setHeld(next)}
        />
      </Loading>
    );
  });
  answers[0]?.();
  await expect.poll(() => input()?.value).toBe("1");
  await userEvent.click(input());
  await userEvent.keyboard("{End}2");
  expect(answers.length, "the app was asked").toBe(2);
  for (const answer of answers) answer();
  await expect.poll(() => input().value).toBe("12");
});

test("clampBehavior corrects the number on blur, refuses an edit, or lets it be", async () => {
  for (const [clampBehavior, typed, left] of [
    ["blur", "150", "100"],
    ["strict", "15", "15"],
    ["none", "150", "150"],
  ] as const) {
    const { input } = alone({ clampBehavior, max: 100 });
    await userEvent.click(input());
    await userEvent.keyboard("150");
    expect(input().value, `${clampBehavior}, typed`).toBe(typed);
    await userEvent.tab();
    expect(input().value, `${clampBehavior}, left`).toBe(left);
  }
});

test("leaving a field that nobody edited keeps the number that decimalScale rounds", async () => {
  const given: unknown[] = [];
  const { input } = alone({
    defaultValue: 1.196,
    decimalScale: 2,
    onChange: (value) => given.push(value),
  });
  await userEvent.click(input());
  await userEvent.tab();
  expect([input().value, given]).toEqual(["1.20", []]);
});

test("leaving a field gives the app the number of a text it holds", async () => {
  const given: unknown[] = [];
  const { input } = alone({ onChange: (value) => given.push(value) });
  await userEvent.click(input());
  await userEvent.keyboard("12345678901234");
  expect(given.at(-1)).toBe("12345678901234");
  await userEvent.tab();
  expect(given.at(-1)).toBe(12345678901234);
});

test("leaving a field keeps the digits of a text that decimalScale rounds", async () => {
  for (const [held, left] of [
    ["1.234", 1.234],
    ["1.196", 1.196],
    ["1.50", 1.5],
  ] as const) {
    const given: unknown[] = [];
    const { input } = alone({
      defaultValue: held,
      decimalScale: 2,
      onChange: (value) => given.push(value),
    });
    await userEvent.click(input());
    await userEvent.tab();
    expect(given, held).toEqual([left]);
  }
});

test("onValueChange stays quiet when leaving the field changes no digit", async () => {
  const heard: string[] = [];
  const given: unknown[] = [];
  const { input } = alone({
    decimalScale: 2,
    fixedDecimalScale: true,
    onChange: (value) => given.push(value),
    onValueChange: ({ value }) => heard.push(value),
  });
  await userEvent.click(input());
  await userEvent.keyboard("5");
  await userEvent.tab();
  expect([given, heard]).toEqual([["5.00", 5], ["5.00"]]);
});

test("a hidden number is on the page only as the value of its password field", async () => {
  const { host, input } = alone({ type: "password", max: 9999 });
  await userEvent.click(input());
  await userEvent.keyboard("1234");
  expect(input().value).toBe("1234");
  const withoutClassNames = host.innerHTML.replaceAll(/ class="[^"]*"/g, "");
  expect(withoutClassNames).not.toContain("1234");
  expect(input().getAttribute("role")).toBeNull();
});

test("a right section of the app has the width of one section, and the controls the width of both", () => {
  const widthOf = (props: Library.NumberInputProps) =>
    alone(props).host.querySelector('[data-position="right"]')?.getBoundingClientRect().width ?? 0;
  const given = widthOf({ rightSection: "%" });
  expect(given).toBe(widthOf({ hideControls: true, rightSection: "%" }));
  expect(given).toBeLessThan(widthOf({}));
});

test("a clear button in the right section takes the size of the field", () => {
  const sizeOf = (size: "sm" | "lg") =>
    mounted(() => (
      <NumberInput aria-label="Price" size={size} rightSection={<Input.ClearButton />} />
    ))
      .host.querySelector(".osechi-InputClearButton-root")
      ?.getAttribute("data-size");
  expect(sizeOf("lg")).not.toBe(sizeOf("sm"));
});

test("an error that is an element is made once and colours the controls", () => {
  let made = 0;
  const Message = () => {
    made += 1;
    return <b>Too many</b>;
  };
  const colour = (view: ReturnType<typeof mounted>) => getComputedStyle(view.control("up")).color;
  const wrong = mounted(() => <NumberInput aria-label="Price" error={<Message />} />);
  expect(made).toBe(1);
  expect(colour(wrong)).not.toBe(colour(alone()));
});

test("isAllowed refuses an edit, and the caret stays where it was", async () => {
  const seen: unknown[] = [];
  const { input, field } = alone({
    defaultValue: 120,
    thousandSeparator: true,
    isAllowed: (values) => {
      seen.push(values);
      return (values.floatValue ?? 0) < 1000;
    },
  });
  await userEvent.click(input());
  input().setSelectionRange(1, 1);
  await userEvent.keyboard("5");
  expect(field()).toBe("1|20");
  expect(seen).toEqual([{ floatValue: 1520, formattedValue: "1,520", value: "1520" }]);
});

test("onValueChange tells what changed the number", async () => {
  const heard: unknown[] = [];
  let setPrice: ((next: number) => void) | undefined;
  const { input, control } = mounted(() => {
    const [value, setValue] = createSignal<number | string>(1);
    setPrice = setValue;
    return (
      <NumberInput
        aria-label="Price"
        prefix="$"
        value={value()}
        onChange={(next: number | string) => setValue(next)}
        onValueChange={({ formattedValue }, { source, event }) =>
          heard.push([formattedValue, source, event?.type])
        }
      />
    );
  });
  await nextTask();
  expect(heard, "at the start").toEqual([]);
  await userEvent.click(input());
  await userEvent.keyboard("{End}2");
  await userEvent.click(control("up"));
  await userEvent.click(control("down"));
  setPrice?.(40);
  flush();
  expect(heard).toEqual([
    ["$12", "event", "input"],
    ["$13", "increment", undefined],
    ["$12", "decrement", undefined],
    ["$40", "prop", undefined],
  ]);
});

test("a bigint stays exact, in edits and in steps", async () => {
  const given: unknown[] = [];
  const { input } = mounted(() => (
    <NumberInput<bigint>
      aria-label="Id"
      defaultValue={9007199254740993n}
      step={2n}
      onChange={(value) => given.push(value)}
    />
  ));
  expect(input().inputMode).toBe("numeric");
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowUp}{End}1.5");
  expect(input().value).toBe("900719925474099515");
  expect(given).toEqual([9007199254740995n, 90071992547409951n, 900719925474099515n]);
});

test("a reset of the form brings defaultValue back", async () => {
  const { host, input } = mounted(() => (
    <form>
      <NumberInput aria-label="Price" defaultValue={5} prefix="$" />
    </form>
  ));
  await userEvent.click(input());
  await userEvent.keyboard("{End}6");
  expect(input().value).toBe("$56");
  host.querySelector("form")?.reset();
  await expect.poll(() => input().value).toBe("$5");
  await userEvent.keyboard("{ArrowUp}");
  expect(input().value).toBe("$6");
});

test("a reset that the app cancels keeps the number", async () => {
  const { host, input } = mounted(() => (
    <form onReset={(event) => event.preventDefault()}>
      <NumberInput aria-label="Price" defaultValue={5} />
    </form>
  ));
  await userEvent.click(input());
  await userEvent.keyboard("{End}6");
  host.querySelector("form")?.reset();
  await nextTask();
  expect(input().value).toBe("56");
});

test("a reset of a form in a shadow root is followed by the next step", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const root = host.attachShadow({ mode: "open" });
  const dispose = render(
    () => (
      <form>
        <NumberInput aria-label="Price" defaultValue={5} />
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
  await userEvent.keyboard("{ArrowUp}");
  expect(input.value).toBe("6");
  root.querySelector("form")?.reset();
  await nextTask();
  await userEvent.keyboard("{ArrowUp}");
  expect(input.value).toBe("6");
});

test("an app that stores the text of each input event keeps the number", async () => {
  const [value, setValue] = createSignal<number | string>(5);
  const { input } = mounted(() => (
    <NumberInput
      aria-label="Price"
      prefix="$"
      value={value()}
      onChange={(next: number | string) => setValue(next)}
      onInput={(event) => setValue(event.currentTarget.value)}
    />
  ));
  await userEvent.click(input());
  await userEvent.keyboard("{End}6");
  expect([value(), input().value]).toEqual([56, "$56"]);
  await userEvent.keyboard("x");
  expect([value(), input().value]).toEqual([56, "$56"]);
});

test("a value of the app that equals the text of an earlier refused edit is shown", async () => {
  const [value, setValue] = createSignal<number | string>(5);
  const [most, setMost] = createSignal(10);
  const { input } = mounted(() => (
    <NumberInput
      aria-label="Price"
      clampBehavior="strict"
      max={most()}
      value={value()}
      onChange={(next: number | string) => setValue(next)}
    />
  ));
  await userEvent.click(input());
  await userEvent.keyboard("{End}6");
  await nextTask();
  expect([value(), input().value]).toEqual([5, "5"]);
  setMost(100);
  setValue("56");
  flush();
  expect([value(), input().value]).toEqual(["56", "56"]);
});

test("handlersRef gives the app the steps, and readonly leaves only them", async () => {
  let handlers: Library.NumberInputHandlers | undefined;
  const { input, control } = alone({
    defaultValue: 1,
    readonly: true,
    handlersRef: (given) => {
      handlers = given;
    },
  });
  expect(control("up")).toBeNull();
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowUp}");
  expect(input().value).toBe("1");
  handlers?.increment();
  handlers?.increment();
  handlers?.decrement();
  flush();
  expect(input().value).toBe("2");
});

test("handlersRef can be the setter of a signal", () => {
  const { host, input } = mounted(() => {
    const [handlers, setHandlers] = createSignal<Library.NumberInputHandlers>();
    return (
      <>
        <NumberInput aria-label="Price" handlersRef={(given) => setHandlers(given)} />
        <button onClick={() => handlers()?.increment()}>More</button>
      </>
    );
  });
  (host.querySelector(":scope > button") as HTMLButtonElement).click();
  flush();
  expect(input().value).toBe("0");
});

test("selectAllOnFocus selects the whole text", async () => {
  const { input } = alone({ defaultValue: 1234, prefix: "$", selectAllOnFocus: true });
  await userEvent.tab();
  expect(document.activeElement).toBe(input());
  await expect
    .poll(() => [input().selectionStart, input().selectionEnd])
    .toEqual([0, input().value.length]);
  await userEvent.keyboard("9");
  expect(input().value).toBe("$9");
});

test("a preventDefault in the app's onKeyDown keeps the number, and its ref gets the input", async () => {
  let given: Element | undefined;
  const { input } = alone({
    defaultValue: 1,
    onKeyDown: (event) => event.preventDefault(),
    ref: (element) => {
      given = element;
    },
  });
  expect(given).toBe(input());
  await userEvent.click(input());
  await userEvent.keyboard("{ArrowUp}");
  expect(input().value).toBe("1");
});

test("a text composed with an input method is read once it ends", () => {
  const given: unknown[] = [];
  const { input } = alone({ onChange: (value) => given.push(value) });
  const element = input();
  element.focus();
  element.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
  element.value = "１２";
  element.dispatchEvent(new InputEvent("input", { bubbles: true, isComposing: true }));
  expect(given).toEqual([]);
  element.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true, data: "１２" }));
  flush();
  expect([element.value, given]).toEqual(["12", [12]]);
});

test("a control is as high as its field and at least 24 pixels wide", () => {
  for (const size of ["xs", "sm", "xl"] as const) {
    const { input, control } = alone({ size });
    for (const direction of ["up", "down"] as const) {
      const { width, height } = control(direction).getBoundingClientRect();
      expect(width, `${size} ${direction} width`).toBeGreaterThanOrEqual(24);
      expect(height, `${size} ${direction} height`).toBeGreaterThanOrEqual(
        Math.max(24, input().offsetHeight - 2),
      );
    }
  }
});

const mediaRulesIn = (rules: CSSRuleList): CSSMediaRule[] =>
  [...rules].flatMap((rule) => [
    ...(rule instanceof CSSMediaRule ? [rule] : []),
    ...("cssRules" in rule ? mediaRulesIn(rule.cssRules as CSSRuleList) : []),
  ]);

test.each(["xs", "sm", "md", "lg", "xl"] as const)(
  "a control of size %s is 40px wide under a finger",
  (size) => {
    const forFingers = [...document.styleSheets]
      .flatMap((sheet) => mediaRulesIn(sheet.cssRules))
      .filter(({ media }) => media.mediaText === "(pointer: coarse)");
    expect(forFingers.length).toBeGreaterThan(0);
    const { control } = alone({ size });
    for (const { media } of forFingers) media.mediaText = "all";
    cleanups.push(() => {
      for (const { media } of forFingers) media.mediaText = "(pointer: coarse)";
    });

    expect(control("up").getBoundingClientRect().width).toBe(40);
  },
);
