import { type JSX, render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type { LibraryExports } from "../../../scripts/library-exports.ts";
import { builtLibraries, linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";
import { createForm } from "../../form/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const { TextInput, TimeInput } = await builtLibraries<LibraryExports>();

beforeAll(linkLibraryStylesheets);

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const input = host.querySelector("input");
  if (input === null) throw new Error("no input");
  return { host, input };
}

test("a form holds the limit that a time typed past it turns into, and judges that limit", async () => {
  const form = createForm({
    initialValues: { visit: "12:00" },
    validateInputOnChange: true,
    validate: { visit: (time: string) => (time > "18:00" ? "We are closed then" : null) },
  });
  const { host, input } = mounted(() => (
    <TimeInput label="Visit" maxTime="18:00" {...form.getInputProps("visit")} />
  ));

  await userEvent.fill(input, "19:30");
  expect(form.getValues().visit, "the typed time").toBe("19:30");
  await expect.poll(() => host.textContent).toContain("We are closed then");

  await userEvent.click(document.body);
  expect(input.value, "shown").toBe("18:00");
  expect(form.getValues().visit, "held").toBe("18:00");
  await expect.poll(() => host.textContent).toBe("Visit");
});

test("a page hears of the limit that replaces a typed time from an input in a shadow root", async () => {
  const outside = document.body.appendChild(document.createElement("div"));
  const inside = outside.attachShadow({ mode: "open" }).appendChild(document.createElement("div"));
  const dispose = render(() => <TimeInput label="Visit" maxTime="18:00" />, inside);
  let heard = 0;
  const count = () => {
    heard += 1;
  };
  document.addEventListener("input", count);
  onTestFinished(() => {
    document.removeEventListener("input", count);
    dispose();
    outside.remove();
  });
  flush();
  const input = inside.querySelector("input");
  if (input === null) throw new Error("no input");
  input.focus();
  input.value = "19:30";
  input.blur();
  expect(input.value, "shown").toBe("18:00");
  expect(heard, "input events the page hears").toBe(1);
});

test("an agent fills a time by its label, held to the limit, and is told that no time came of other text", async () => {
  const agent = await createAgent();
  const heard: string[] = [];
  const { input } = mounted(() => (
    <AgentFields>
      <TimeInput
        label="Visit"
        defaultValue="12:00"
        maxTime="18:00"
        onChange={(event) => heard.push(event.currentTarget.value)}
      />
    </AgentFields>
  ));
  const seen = () => agent.snapshot().find((entry) => entry.offPage !== true);
  const fill = (time: string) =>
    agent.act({ steps: [{ ref: "Visit", action: "setValue", args: [time] }] });
  expect(seen()).toMatchObject({ component: "input", label: "Visit", value: "12:00" });

  expect((await fill("09:30")).ok).toBe(true);
  expect([input.value, seen()?.value]).toEqual(["09:30", "09:30"]);

  await fill("19:30");
  expect([input.value, seen()?.value]).toEqual(["18:00", "18:00"]);
  expect(heard).toEqual(["09:30", "19:30", "18:00"]);

  await fill("noon");
  expect([input.value, seen()?.value]).toEqual(["", ""]);
});

function styleRulesIn(list: CSSRuleList): CSSStyleRule[] {
  return [...list].flatMap((rule) => {
    if (rule instanceof CSSStyleRule) return [rule];
    return "cssRules" in rule && rule.cssRules instanceof CSSRuleList
      ? styleRulesIn(rule.cssRules)
      : [];
  });
}

function lookOf(input: HTMLInputElement, pseudoElement: string) {
  const rules = [...document.styleSheets].flatMap((sheet) => styleRulesIn(sheet.cssRules));
  const reaching = rules.filter(({ selectorText }) => {
    const start = selectorText.indexOf("::");
    return (
      selectorText.slice(start) === pseudoElement && input.matches(selectorText.slice(0, start))
    );
  });
  return Object.fromEntries(
    ["background-color", "color"].map((property) => [
      property,
      reaching.reduce((held, { style }) => style.getPropertyValue(property) || held, ""),
    ]),
  );
}

function keepsRuleOf(selector: string): boolean {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`${selector} { color: red }`);
  return sheet.cssRules.length === 1;
}

test.for(["hour", "minute", "second", "ampm"])(
  "the %s takes the accent only while it has the focus itself, in an engine that draws it so, and the error's colour with an error",
  (field) => {
    const at = `::-webkit-datetime-edit-${field}-field`;
    const { input: plain } = mounted(() => <TimeInput label="Visit" />);
    const { input: wrong } = mounted(() => <TimeInput label="Visit" error="We are closed then" />);
    const accent = (look: Readonly<Record<string, string>>) =>
      keepsRuleOf(`input${at}:focus-within`) ? look : { "background-color": "", color: "" };
    plain.focus();
    expect(lookOf(plain, at), "beside the focus").toEqual({ "background-color": "", color: "" });
    expect(lookOf(plain, `${at}:focus-within`), "with the focus").toEqual(
      accent({
        "background-color": "var(--osechi-color-primary-1)",
        color: "var(--osechi-color-primary-9)",
      }),
    );
    expect(lookOf(wrong, at), "with an error").toEqual({
      "background-color": "",
      color: "var(--osechi-color-red-9)",
    });
    expect(lookOf(wrong, `${at}:focus-within`), "with an error and the focus").toEqual(
      accent({
        "background-color": "var(--osechi-color-red-1)",
        color: "var(--osechi-color-red-9)",
      }),
    );
  },
);

function placeholderRulesOf(input: HTMLInputElement): string[] {
  return [...document.styleSheets]
    .flatMap((sheet) => styleRulesIn(sheet.cssRules))
    .filter(({ selectorText, style }) => {
      const [on = "", part] = selectorText.split("::");
      return part === "before" && style.content === "attr(placeholder)" && input.matches(on);
    })
    .map(({ parentRule }) =>
      parentRule instanceof CSSSupportsRule ? parentRule.conditionText : "every browser",
    );
}

test("an empty time shows its placeholder in a touch Safari, which draws nothing in its place, and in no other browser", () => {
  const { input: empty } = mounted(() => <TimeInput label="Visit" placeholder="Choose" />);
  const { input: held } = mounted(() => (
    <TimeInput label="Visit" placeholder="Choose" defaultValue="10:30" />
  ));
  expect(placeholderRulesOf(empty), "empty").toEqual(["(-webkit-touch-callout: none)"]);
  expect(placeholderRulesOf(held), "with a time").toEqual([]);
});

test("a required time that a submit found missing keeps the line of an error while it has the focus, as a text does", async () => {
  const lineOf = async (view: () => JSX.Element) => {
    const { host, input } = mounted(() => <form>{view()}</form>);
    host.querySelector("form")?.requestSubmit();
    await userEvent.click(document.body);
    await userEvent.click(input);
    expect(input.matches(":user-invalid:focus"), "the submit found it missing").toBe(true);
    input.style.transition = "none";
    const { outlineColor, outlineWidth } = getComputedStyle(input);
    return [outlineColor, outlineWidth];
  };

  const text = await lineOf(() => <TextInput label="Name" required />);
  expect(await lineOf(() => <TimeInput label="Visit" required />)).toEqual(text);
});

test("the app's ref is called once, with the input", () => {
  const given: Element[] = [];
  const { input } = mounted(() => <TimeInput ref={(element: Element) => given.push(element)} />);
  expect(given).toEqual([input]);
});

test("data-empty follows a form's reset, to a first time and to none, also when the form keeps the event to itself", async () => {
  const { host } = mounted(() => (
    <form onReset={(event) => event.stopPropagation()}>
      <TimeInput label="Visit" defaultValue="09:15" />
      <TimeInput label="Leave" />
    </form>
  ));
  const [visit, leave] = [...host.querySelectorAll("input")] as const;
  if (visit === undefined || leave === undefined) throw new Error("no inputs");
  const marks = () => [visit, leave].map((input) => input.hasAttribute("data-empty"));
  await userEvent.fill(visit, "");
  await userEvent.fill(leave, "10:30");
  await expect.poll(marks, { message: "typed" }).toEqual([true, false]);
  host.querySelector("form")?.reset();
  await expect.poll(marks, { message: "reset" }).toEqual([false, true]);
});

test("an app that takes the held time as the input is left can still have one typed, and data-empty says what the input shows", async () => {
  const [time, setTime] = createSignal("");
  const { input } = mounted(() => (
    <TimeInput
      label="Visit"
      value={time()}
      onBlur={(event) => setTime(event.currentTarget.value)}
    />
  ));
  await userEvent.fill(input, "14:45");
  await expect.poll(() => input.hasAttribute("data-empty")).toBe(false);
  expect(input.value, "typed").toBe("14:45");
  input.blur();
  flush();
  expect(time(), "held").toBe("14:45");
});

test("data-empty stays while the app refuses each time", async () => {
  const { input } = mounted(() => <TimeInput label="Visit" value="" onInput={() => {}} />);
  await userEvent.fill(input, "14:45");
  await expect.poll(() => input.value, { message: "shown" }).toBe("");
  await expect.poll(() => input.hasAttribute("data-empty")).toBe(true);
});

test("the app hears each second typed into a time it holds with seconds", async () => {
  const [time, setTime] = createSignal("12:30:15");
  const { input } = mounted(() => (
    <TimeInput
      label="Visit"
      value={time()}
      onInput={(event) => setTime(event.currentTarget.value)}
    />
  ));
  input.value = "12:30:00";
  input.dispatchEvent(new Event("input", { bubbles: true }));
  flush();
  expect(time(), "as the first digit is typed").toBe("12:30:00");
  expect(input.step, "the browser still asks for seconds").toBe("1");
});
