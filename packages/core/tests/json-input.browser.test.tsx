import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { JsonInput } = (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

const placeForTab = () => <button type="button">Next</button>;

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <>
        {view()}
        {placeForTab()}
      </>
    ),
    host,
  );
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  const area = () => host.querySelector("textarea") as HTMLTextAreaElement;
  return { host, area, isMarked: () => area().hasAttribute("data-error") };
}

const written = async (area: HTMLTextAreaElement, text: string) => {
  await userEvent.fill(area, text);
  await userEvent.tab();
};

test("text the app takes is laid out through onChange, and a layout the app refuses is not shown", async () => {
  const [text, setText] = createSignal("");
  const [takes, setTakes] = createSignal(true);
  const { area } = mounted(() => (
    <JsonInput
      label="Settings"
      formatOnBlur
      value={text()}
      onChange={(next) => {
        if (takes() || !next.includes("\n")) setText(next);
      }}
    />
  ));
  await written(area(), '{"a":1}');
  await expect.poll(() => area().value).toBe('{\n  "a": 1\n}');
  setTakes(false);
  await written(area(), "[1]");
  await expect.poll(() => area().value).toBe("[1]");
});

test("a reset of the form brings the first text back and checks it, one that is prevented changes nothing, and text written right after one is checked", async () => {
  const { host, area, isMarked } = mounted(() => (
    <form>
      <JsonInput label="Settings" defaultValue="{}" />
    </form>
  ));
  const form = host.querySelector("form") as HTMLFormElement;
  const prevent = (event: Event) => event.preventDefault();
  form.addEventListener("reset", prevent);
  await written(area(), "{");
  await expect.poll(isMarked).toBe(true);
  form.reset();
  await new Promise((resolve) => setTimeout(resolve));
  flush();
  expect(isMarked()).toBe(true);
  form.removeEventListener("reset", prevent);
  form.reset();
  await expect.poll(isMarked).toBe(false);
  expect(area().value).toBe("{}");
  form.reset();
  area().value = "{";
  area().dispatchEvent(new InputEvent("input", { bubbles: true }));
  await new Promise((resolve) => setTimeout(resolve));
  flush();
  expect(isMarked()).toBe(true);
});

test("a JsonInput takes the props of a form's field, and the form holds its text", async () => {
  const sent: unknown[] = [];
  const { host, area } = mounted(() => {
    const form = createForm({ initialValues: { settings: "[]" } });
    return (
      <form onSubmit={form.onSubmit((values) => sent.push(values.settings))}>
        <JsonInput label="Settings" formatOnBlur {...form.getInputProps("settings")} />
      </form>
    );
  });
  await written(area(), "[1]");
  await expect.poll(() => area().value).toBe("[\n  1\n]");
  (host.querySelector("form") as HTMLFormElement).requestSubmit();
  await expect.poll(() => sent).toEqual(["[\n  1\n]"]);
});

test("text written without the focus, as an agent writes it, is checked at once", async () => {
  const { area, isMarked } = mounted(() => <JsonInput label="Settings" defaultValue="{" />);
  expect(isMarked()).toBe(true);
  const writes = (text: string) => {
    area().value = text;
    area().dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  writes("{}");
  await expect.poll(isMarked).toBe(false);
  writes("{");
  await expect.poll(isMarked).toBe(true);
});

test("text typed into a field that took the focus unheard, as before hydration, is no error yet", async () => {
  const { area, isMarked } = mounted(() => {
    const [text, setText] = createSignal("");
    return <JsonInput label="Settings" value={text()} onChange={(next) => setText(next)} />;
  });
  const unheard = (event: Event) => event.stopImmediatePropagation();
  window.addEventListener("focus", unheard, { capture: true });
  area().focus();
  window.removeEventListener("focus", unheard, { capture: true });
  await userEvent.keyboard("[[1");
  await expect.poll(() => area().value).toBe("[1");
  expect(isMarked()).toBe(false);
  await userEvent.tab();
  await expect.poll(isMarked).toBe(true);
});

test("a serialize that throws as the focus leaves still lets the next text be checked", async () => {
  const [text, setText] = createSignal("[1]");
  const { area, isMarked } = mounted(() => (
    <JsonInput
      label="Settings"
      formatOnBlur
      value={text()}
      serialize={() => {
        throw new Error("no text for this value");
      }}
    />
  ));
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => {
    thrown.push(event.message);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("error", hear, { capture: true });
  cleanups.push(() => window.removeEventListener("error", hear, { capture: true }));
  area().focus();
  area().blur();
  expect(thrown).toEqual([expect.stringContaining("no text for this value")]);
  setText("[");
  await expect.poll(isMarked).toBe(true);
});

test("a field that was entered and left without an edit follows a new defaultValue", async () => {
  const [first, setFirst] = createSignal("{}");
  const { area, isMarked } = mounted(() => <JsonInput label="Settings" defaultValue={first()} />);
  area().focus();
  area().blur();
  setFirst("{");
  await expect.poll(() => area().value).toBe("{");
  await expect.poll(isMarked).toBe(true);
});

test("an edited or laid out field, which keeps its text over a new defaultValue, is checked by that text", async () => {
  const [first, setFirst] = createSignal("[1]");
  const [layout, setLayout] = createSignal(false);
  const { area, isMarked } = mounted(() => (
    <JsonInput label="Settings" defaultValue={first()} formatOnBlur={layout()} />
  ));
  await userEvent.click(area());
  await userEvent.keyboard("{End}2{Backspace}");
  await userEvent.tab();
  setFirst("{");
  await expect.poll(() => area().defaultValue).toBe("{");
  expect(area().value).toBe("[1]");
  expect(isMarked()).toBe(false);
  setLayout(true);
  flush();
  area().focus();
  area().blur();
  await expect.poll(() => area().value).toBe("[\n  1\n]");
  setFirst("}");
  await expect.poll(() => area().defaultValue).toBe("}");
  expect(isMarked()).toBe(false);
});

test("a field that is only laid out keeps that text over a new defaultValue, and is checked by it", async () => {
  const [first, setFirst] = createSignal("[1]");
  const { area, isMarked } = mounted(() => (
    <JsonInput label="Settings" defaultValue={first()} formatOnBlur />
  ));
  area().focus();
  area().blur();
  await expect.poll(() => area().value).toBe("[\n  1\n]");
  setFirst("{");
  await expect.poll(() => area().defaultValue).toBe("{");
  expect(isMarked()).toBe(false);
});

test("text equal to the default stays the text that is checked after a prevented reset, and after a layout that follows a reset", async () => {
  const laidOut = "[\n  1\n]";
  const [first, setFirst] = createSignal(laidOut);
  const [resets, setResets] = createSignal(false);
  const { host, area, isMarked } = mounted(() => (
    <form onReset={(event) => !resets() && event.preventDefault()}>
      <JsonInput
        label="Settings"
        defaultValue={first()}
        formatOnBlur={resets()}
        onBlur={(event) => resets() && event.currentTarget.form?.reset()}
      />
    </form>
  ));
  const staysValidOver = async (next: string) => {
    await new Promise((resolve) => setTimeout(resolve));
    setFirst(next);
    await expect.poll(() => area().defaultValue).toBe(next);
    expect(area().value).toBe(laidOut);
    expect(isMarked()).toBe(false);
    setFirst(laidOut);
    flush();
  };
  await userEvent.click(area());
  await userEvent.keyboard("2{Backspace}");
  await userEvent.tab();
  (host.querySelector("form") as HTMLFormElement).reset();
  await staysValidOver("{");
  setResets(true);
  flush();
  area().focus();
  area().blur();
  await staysValidOver("}");
});

test("a field that is laid out while its form is being reset is checked by the text the reset brings back", async () => {
  const { host, area, isMarked } = mounted(() => (
    <form onReset={() => area().blur()}>
      <JsonInput label="Settings" defaultValue="{" formatOnBlur />
    </form>
  ));
  await userEvent.fill(area(), "[1]");
  (host.querySelector("form") as HTMLFormElement).reset();
  await expect.poll(() => area().value).toBe("{");
  await expect.poll(isMarked).toBe(true);
});

test("text that the app's onBlur writes into the field is the text that is checked", async () => {
  const { area, isMarked } = mounted(() => (
    <JsonInput
      label="Settings"
      onBlur={(event) => {
        event.currentTarget.value = event.currentTarget.value.replace("a", '"a"');
      }}
    />
  ));
  await written(area(), "[a]");
  expect(area().value).toBe('["a"]');
  await expect.poll(() => area().matches(":focus")).toBe(false);
  flush();
  expect(isMarked()).toBe(false);
});

test("a deserialize or a serialize that still loads lays nothing out as the focus leaves, and raises no error", async () => {
  const thrown: string[] = [];
  const hear = (event: ErrorEvent) => thrown.push(event.message);
  window.addEventListener("error", hear);
  cleanups.push(() => window.removeEventListener("error", hear));
  const loaded = Promise.withResolvers<typeof JSON>();
  const readsLate = mounted(() => {
    const codec = createMemo(() => loaded.promise);
    return (
      <Loading>
        <JsonInput label="Reads" formatOnBlur deserialize={(text) => codec().parse(text)} />
      </Loading>
    );
  });
  const writesLate = mounted(() => {
    const codec = createMemo(() => loaded.promise);
    return (
      <Loading>
        <JsonInput label="Writes" formatOnBlur serialize={codec().stringify} />
      </Loading>
    );
  });
  for (const field of [readsLate.area(), writesLate.area()]) {
    field.focus();
    field.value = "[1]";
    field.blur();
    expect(field.value).toBe("[1]");
  }
  expect(thrown).toEqual([]);
  loaded.resolve(JSON);
  await expect.poll(() => readsLate.area().value).toBe("[1]");
});

test("a field that leaves the page while it has the focus raises no error", async () => {
  const [shown, setShown] = createSignal(true);
  const { host, area } = mounted(() => (
    <Show when={shown()}>
      <JsonInput label="Settings" formatOnBlur />
    </Show>
  ));
  await userEvent.fill(area(), "[1]");
  setShown(false);
  await expect.poll(() => host.querySelector("textarea")).toBeNull();
});

test("a default text with the line ends of Windows is back after a reset, and a new one is then followed", async () => {
  const [first, setFirst] = createSignal("[\r\n1,\r2]");
  const { host, area, isMarked } = mounted(() => (
    <form>
      <JsonInput label="Settings" defaultValue={first()} />
    </form>
  ));
  await written(area(), "{");
  await expect.poll(isMarked).toBe(true);
  host.querySelector("form")?.reset();
  await expect.poll(isMarked).toBe(false);
  setFirst("{");
  flush();
  expect(isMarked()).toBe(true);
});

test("text of spaces alone is no error, and a reset of another form leaves the text checked as it is", async () => {
  const { host, area, isMarked } = mounted(() => (
    <>
      <form>
        <JsonInput label="Settings" defaultValue="{}" />
      </form>
      <form data-testid="other" />
    </>
  ));
  await written(area(), "{");
  await expect.poll(isMarked).toBe(true);
  area().value = "{}";
  host.querySelector<HTMLFormElement>("[data-testid=other]")?.reset();
  await new Promise((resolve) => setTimeout(resolve));
  flush();
  expect(isMarked()).toBe(true);
  await written(area(), "  ");
  await expect.poll(isMarked).toBe(false);
});

test("a reset that a handler of the form keeps from the page still clears the error", async () => {
  const { host, area, isMarked } = mounted(() => (
    <form>
      <JsonInput label="Settings" defaultValue="{}" />
    </form>
  ));
  await written(area(), "{");
  await expect.poll(isMarked).toBe(true);
  const form = host.querySelector("form") as HTMLFormElement;
  form.addEventListener("reset", (event) => event.stopPropagation());
  form.reset();
  await expect.poll(isMarked).toBe(false);
});
