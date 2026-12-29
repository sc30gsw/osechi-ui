import { type JSX, render } from "@solidjs/web";
import { createSignal, flush, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { createForm } from "../../form/src/index.ts";

const { JsonInput } = (await import("#/dist/index.js")) as typeof Library;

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

test("a reset of the form brings the first text back and checks it, and one that is prevented changes nothing", async () => {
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
