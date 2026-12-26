import { render, type ComponentProps, type JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Input, InputBase, Textarea, TextInput } =
  (await import("#/dist/index.js")) as typeof Library;

const cleanups: (() => void)[] = [];

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});

type Field = HTMLInputElement | HTMLTextAreaElement;

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  cleanups.push(() => {
    dispose();
    host.remove();
  });
  flush();
  return host.querySelector("input, textarea") as Field;
}

const settled = () => new Promise((resolve) => setTimeout(resolve));

function caretAt(field: Field, at: number) {
  field.focus();
  field.setSelectionRange(at, at);
}

function put(field: Field, value: string, init: InputEventInit = {}) {
  field.value = value;
  field.dispatchEvent(new InputEvent("input", { bubbles: true, ...init }));
}

const composition = (field: Field, type: "compositionstart" | "compositionend") =>
  field.dispatchEvent(new CompositionEvent(type, { bubbles: true }));

type Held = Pick<ComponentProps<"input">, "value"> & {
  readonly onInput?: (event: InputEvent & { currentTarget: Field }) => void;
  readonly onChange?: (event: Event & { currentTarget: Field }) => void;
};

const fields: readonly { readonly name: string; readonly view: (held: Held) => JSX.Element }[] = [
  { name: "Input", view: (held) => <Input aria-label="City" {...held} /> },
  {
    name: "Input of a textarea",
    view: (held) => <Input component="textarea" aria-label="City" {...held} />,
  },
  { name: "InputBase", view: (held) => <InputBase label="City" {...held} /> },
  { name: "TextInput", view: (held) => <TextInput label="City" {...held} /> },
  { name: "Textarea", view: (held) => <Textarea label="City" {...held} /> },
  { name: "Textarea with autosize", view: (held) => <Textarea label="City" autosize {...held} /> },
];

for (const { name, view } of fields) {
  test(`${name}: text the app refuses goes, the caret stays where it was, and text it takes stays`, async () => {
    const [city, setCity] = createSignal("Kyoto");
    const field = mounted(() =>
      view({
        get value() {
          return city();
        },
        onInput: (event) => {
          if (!event.currentTarget.value.includes("x")) setCity(event.currentTarget.value);
        },
      }),
    );
    caretAt(field, 2);

    await userEvent.keyboard("x");
    expect([field.value, field.selectionStart], "refused").toEqual(["Kyoto", 2]);

    await userEvent.keyboard("o");
    expect([field.value, city(), field.selectionStart], "taken").toEqual(["Kyooto", "Kyooto", 3]);

    await userEvent.keyboard("xx{Backspace}");
    expect([field.value, field.selectionStart], "a key later").toEqual(["Kyoto", 2]);
  });
}

test("a deletion the app refuses comes back, with the caret where it was", async () => {
  const field = mounted(() => <TextInput label="City" value="Kyoto" onInput={() => {}} />);
  caretAt(field, 2);

  await userEvent.keyboard("{Backspace}");
  expect([field.value, field.selectionStart], "Backspace").toEqual(["Kyoto", 2]);

  await userEvent.keyboard("{Delete}");
  expect([field.value, field.selectionStart], "Delete").toEqual(["Kyoto", 2]);
});

test("a value with no handler shows the app's text alone", async () => {
  const field = mounted(() => <TextInput label="City" value="Kyoto" />);
  await userEvent.type(field, "x");
  expect(field.value).toBe("Kyoto");
});

test("a field with a defaultValue, a null value or none keeps what the user types", async () => {
  for (const given of [{ defaultValue: "a" }, { value: undefined }, { value: null as never }]) {
    const field = mounted(() => <TextInput label="City" onInput={() => {}} {...given} />);
    await userEvent.type(field, "xy");
    expect(field.value, JSON.stringify(given)).toContain("xy");
  }
});

test("an app that listens to onChange alone gets the whole text on leaving, and one it refuses then goes", async () => {
  const [city, setCity] = createSignal("");
  const field = mounted(() => (
    <TextInput
      label="City"
      value={city()}
      onChange={(event) => {
        if (event.currentTarget.value !== "Nowhere") setCity(event.currentTarget.value);
      }}
    />
  ));
  await userEvent.type(field, "Osaka");
  expect(field.value, "while it is typed").toBe("Osaka");
  await userEvent.tab();
  expect([field.value, city()], "taken").toEqual(["Osaka", "Osaka"]);

  await userEvent.fill(field, "Nowhere");
  await userEvent.click(document.body);
  field.blur();
  await settled();
  expect([field.value, city()], "refused").toEqual(["Osaka", "Osaka"]);
});

test("a form around the field can take the text, and a handler can stop the event", async () => {
  const [city, setCity] = createSignal("");
  const field = mounted(() => (
    <form onInput={(event) => setCity((event.target as HTMLInputElement).value)}>
      <TextInput label="City" value={city()} />
    </form>
  ));
  await userEvent.type(field, "Nara");
  expect([field.value, city()], "taken by the form").toEqual(["Nara", "Nara"]);

  const stopped = mounted(() => (
    <TextInput label="City" value="Nara" onInput={(event) => event.stopPropagation()} />
  ));
  await userEvent.type(stopped, "x");
  expect(stopped.value, "stopped").toBe("Nara");
});

test("text being composed stays until the composition ends, and a refused one goes then", async () => {
  const [city, setCity] = createSignal("");
  let takes = false;
  const field = mounted(() => (
    <TextInput
      label="City"
      value={city()}
      onInput={(event) => {
        if (takes) setCity(event.currentTarget.value);
      }}
    />
  ));
  field.focus();
  composition(field, "compositionstart");
  put(field, "き", { isComposing: true });
  await settled();
  expect(field.value, "while it is composed").toBe("き");
  put(field, "京", { isComposing: true });
  composition(field, "compositionend");
  await settled();
  expect(field.value, "refused").toBe("");

  takes = true;
  composition(field, "compositionstart");
  put(field, "京", { isComposing: true });
  composition(field, "compositionend");
  await settled();
  expect([field.value, city()], "taken").toEqual(["京", "京"]);
});

test("a composition that starts as the one before it ends is left alone", async () => {
  const field = mounted(() => <TextInput label="City" value="" onInput={() => {}} />);
  field.focus();
  composition(field, "compositionstart");
  put(field, "한", { isComposing: true });
  composition(field, "compositionend");
  composition(field, "compositionstart");
  put(field, "한그", { isComposing: true });
  await settled();
  expect(field.value, "the next one").toBe("한그");
  composition(field, "compositionend");
  await settled();
  expect(field.value, "ended").toBe("");
});

test("an app that takes text only once it is composed gets it, where the browser sends input after the composition", async () => {
  const [city, setCity] = createSignal("");
  const field = mounted(() => (
    <TextInput
      label="City"
      value={city()}
      onInput={(event) => {
        if (!event.isComposing) setCity(event.currentTarget.value);
      }}
    />
  ));
  field.focus();
  composition(field, "compositionstart");
  put(field, "京", { isComposing: true });
  composition(field, "compositionend");
  await Promise.resolve();
  put(field, field.value);
  await settled();
  expect([field.value, city()]).toEqual(["京", "京"]);
});

test("a number field keeps another writing of the app's number, and a refused number goes", async () => {
  const [count, setCount] = createSignal(1);
  const field = mounted(() => (
    <TextInput
      label="Count"
      type="number"
      value={count()}
      onInput={(event) => {
        const next = event.currentTarget.valueAsNumber;
        if (next < 100) setCount(next);
      }}
    />
  ));
  await userEvent.type(field, "0");
  expect([field.value, count()], "taken").toEqual(["10", 10]);
  put(field, "10.0");
  await settled();
  expect(field.value, "the same number").toBe("10.0");
  put(field, "1000");
  await settled();
  expect(Number(field.value), "refused").toBe(10);
});

test("text the app takes stays while the app's update loads, and a refused one goes then too", async () => {
  const [city, setCity] = createSignal("a");
  let land = () => {};
  const field = mounted(() => {
    const found = createMemo(() => {
      const query = city();
      if (query === "a") return query;
      return new Promise<string>((resolve) => (land = () => resolve(query)));
    });
    return (
      <Loading fallback="Loading">
        <TextInput
          label="City"
          value={city()}
          onInput={(event) => {
            if (!event.currentTarget.value.includes("x")) setCity(event.currentTarget.value);
          }}
        />
        <output>{found()}</output>
      </Loading>
    );
  });
  await userEvent.type(field, "b");
  await settled();
  expect(field.value, "taken").toBe("ab");
  await userEvent.type(field, "x");
  await settled();
  expect(field.value, "refused").toBe("ab");
  land();
  await settled();
  expect(field.value, "landed").toBe("ab");
});

test("a field that leaves the page as it hears of text reads its value no more", async () => {
  const [stay, setStay] = createSignal<{ city: string } | undefined>({ city: "Kyoto" });
  const errors: string[] = [];
  const hear = (event: ErrorEvent) => void errors.push(event.message);
  const reject = (event: PromiseRejectionEvent) => void errors.push(String(event.reason));
  window.addEventListener("error", hear);
  window.addEventListener("unhandledrejection", reject);
  const field = mounted(() => (
    <Show when={stay()}>
      {(held) => <TextInput label="City" value={held().city} onInput={() => setStay(undefined)} />}
    </Show>
  ));
  await userEvent.type(field, "x");
  await settled();
  window.removeEventListener("error", hear);
  window.removeEventListener("unhandledrejection", reject);
  expect(field.isConnected).toBe(false);
  expect(errors).toEqual([]);
});
