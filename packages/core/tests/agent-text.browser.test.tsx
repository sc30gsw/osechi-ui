import { createComponent, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, merge, Show } from "solid-js";
import { afterEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { AgentFields } = await import("#/dist/agent.jsx");
const { createAgent } = await import("#/dist/headless.js");
const library = (await import("#/dist/index.js")) as typeof Library;

const open: (() => void)[] = [];

afterEach(() => {
  for (const close of open.splice(0)) close();
});

async function mount(view: () => ReturnType<typeof createComponent>) {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(() => <AgentFields>{view()}</AgentFields>, host);
  open.push(() => {
    dispose();
    host.remove();
  });
  const drawn = () => host.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea");
  await expect.poll(drawn).not.toBeNull();
  const control = drawn();
  if (control === null) throw new Error("No control was drawn.");
  return {
    control,
    host,
    seen: () => agent.snapshot().find((entry) => entry.offPage !== true),
    act: (action: string, ...args: unknown[]) =>
      agent.act({ steps: [{ ref: "Name", action, args }] }),
  };
}

type Heard = { readonly currentTarget: { readonly value: string } };

type FieldProps = {
  readonly value?: string;
  readonly inputWrapperOrder?: ("label" | "input")[];
  readonly defaultValue?: string;
  readonly disabled?: boolean;
  readonly readonly?: boolean;
  readonly ref?: (element: Element) => void;
  readonly onInput?: (event: Heard) => void;
  readonly onChange?: (event: Heard) => void;
};

const fields = [
  [
    "input",
    (props: FieldProps) => createComponent(library.TextInput, merge(props, { label: "Name" })),
  ],
  [
    "textarea",
    (props: FieldProps) => createComponent(library.Textarea, merge(props, { label: "Name" })),
  ],
] as const;

for (const [kind, drawn] of fields) {
  const field = (props: FieldProps) => () => drawn(props);

  test(`an agent reads, fills and clears a ${kind} by its label, and the app hears each edit`, async () => {
    const heard: string[] = [];
    const probe = await mount(
      field({
        defaultValue: "Ann",
        onInput: (event) => heard.push(`input ${event.currentTarget.value}`),
        onChange: (event) => heard.push(`change ${event.currentTarget.value}`),
      }),
    );
    expect(probe.seen()).toMatchObject({
      component: kind,
      label: "Name",
      value: "Ann",
      actions: ["setValue", "clear"],
    });

    expect((await probe.act("setValue", "Bo")).error).toBeUndefined();
    expect(probe.control.value).toBe("Bo");
    expect((await probe.act("clear")).error).toBeUndefined();
    expect(probe.control.value).toBe("");
    expect(heard).toEqual(["input Bo", "change Bo", "input ", "change "]);
  });

  for (const handler of ["onInput", "onChange"] as const) {
    test(`an agent is told what a ${kind} shows once an app that hears ${handler} answers`, async () => {
      const [held, setHeld] = createSignal("one");
      const probe = await mount(() =>
        drawn({
          get value() {
            return held();
          },
          [handler]: (event: Heard) => {
            const { value } = event.currentTarget;
            if (!value.startsWith("x")) setHeld(value.toUpperCase());
          },
        }),
      );

      await probe.act("setValue", "two");
      expect([held(), probe.control.value, probe.seen()?.value]).toEqual(["TWO", "TWO", "TWO"]);

      const refused = await probe.act("setValue", "xno");
      expect(refused.ok).toBe(false);
      expect([held(), probe.control.value, probe.seen()?.value]).toEqual(["TWO", "TWO", "TWO"]);

      setHeld("later");
      flush();
      expect(probe.seen()?.value).toBe("later");
    });
  }

  test(`an app that rewrites a ${kind}'s text on input hears its own text on change`, async () => {
    const [held, setHeld] = createSignal("");
    const heard: string[] = [];
    const probe = await mount(() =>
      drawn({
        get value() {
          return held();
        },
        onInput: (event) => setHeld(event.currentTarget.value.toUpperCase()),
        onChange: (event) => heard.push(event.currentTarget.value),
      }),
    );
    await probe.act("setValue", "two");
    expect(heard).toEqual(["TWO"]);
  });

  test(`a ${kind} that is drawn again shows the text the app holds, not the text of the one before`, async () => {
    const [order, setOrder] = createSignal<("label" | "input")[]>(["label", "input"]);
    const [held, setHeld] = createSignal("");
    const probe = await mount(() =>
      drawn({
        get inputWrapperOrder() {
          return order();
        },
        get value() {
          return held();
        },
        onInput: (event) => setHeld(event.currentTarget.value),
      }),
    );
    await probe.act("setValue", "typed");
    setOrder(["label"]);
    setHeld("");
    flush();
    expect(probe.host.querySelector(kind)).toBeNull();
    setOrder(["label", "input"]);
    flush();
    await expect.poll(() => probe.seen()?.value).toBe("");
    expect(probe.host.querySelector(kind)?.value).toBe("");
    expect((await probe.act("setValue", "again")).ok).toBe(true);
    expect(probe.host.querySelector(kind)?.value).toBe("again");
  });

  test(`an agent sees and clears a first text of a ${kind} that comes late, and a later one still shows`, async () => {
    const [first, setFirst] = createSignal("");
    const probe = await mount(() =>
      drawn({
        get defaultValue() {
          return first();
        },
      }),
    );
    for (const text of ["Ann", "Bo", "", "Cy"]) {
      setFirst(text);
      flush();
      await expect.poll(() => probe.seen()?.value).toBe(text);
      expect(probe.control.value).toBe(text);
    }
    expect((await probe.act("clear")).ok).toBe(true);
    expect(probe.control.value).toBe("");
  });

  test(`an agent sees and clears a first text of a ${kind} that its page waited for`, async () => {
    const probe = await mount(() => {
      const user = createMemo(async () => {
        await new Promise((resolve) => setTimeout(resolve));
        return "Ann";
      });
      return (
        <Loading>
          {drawn({
            get defaultValue() {
              return user();
            },
          })}
        </Loading>
      );
    });
    expect(probe.control.value).toBe("Ann");
    await expect.poll(() => probe.seen()?.value).toBe("Ann");
    expect((await probe.act("clear")).ok).toBe(true);
    expect(probe.host.querySelector(kind)?.value).toBe("");
  });

  test(`an agent sees what a user types in a ${kind}, what code writes and what a reset brings back`, async () => {
    const probe = await mount(field({ defaultValue: "start" }));
    probe.control.value = "by code";
    expect(probe.seen()?.value).toBe("by code");

    probe.control.focus();
    document.execCommand("insertText", false, "!");
    expect(probe.seen()?.value).toBe(probe.control.value);
    expect(probe.control.value).toContain("!");

    const form = document.createElement("form");
    probe.host.replaceWith(form);
    form.append(probe.host);
    form.reset();
    await expect.poll(() => probe.seen()?.value).toBe("start");
    form.replaceWith(probe.host);
  });

  for (const state of ["disabled", "readonly"] as const) {
    test(`an agent reads a ${state} ${kind} and cannot fill it`, async () => {
      const probe = await mount(field({ defaultValue: "kept", [state]: true }));
      expect(probe.seen()).toMatchObject({ label: "Name", value: "kept" });
      expect((await probe.act("setValue", "other")).ok).toBe(false);
      expect(probe.control.value).toBe("kept");
    });
  }

  test(`a ${kind} gets no attribute for the agent and keeps the app's ref`, async () => {
    const given: Element[] = [];
    const probe = await mount(field({ ref: (element: Element) => given.push(element) }));
    expect(given).toEqual([probe.control]);
    expect(
      probe.control
        .getAttributeNames()
        .filter((name) => /^(?:role|data-(?:slot|filled))$/.test(name)),
    ).toEqual([]);
  });
}

test("an agent never reads the text of a password, also one that turns visible", async () => {
  const [type, setType] = createSignal<"password" | "text">("password");
  const probe = await mount(() =>
    createComponent(library.TextInput, {
      label: "Name",
      defaultValue: "hunter2",
      get type() {
        return type();
      },
    }),
  );
  expect(JSON.stringify(probe.seen())).not.toContain("hunter2");
  setType("text");
  flush();
  expect(JSON.stringify(probe.seen())).not.toContain("hunter2");
});

test("a ref that the app changes gets the input too", async () => {
  const [second, setSecond] = createSignal(false);
  const given: string[] = [];
  const first = () => given.push("first");
  const next = () => given.push("second");
  await mount(() =>
    createComponent(library.TextInput, {
      label: "Name",
      get ref() {
        return second() ? next : first;
      },
    }),
  );
  setSecond(true);
  flush();
  expect(given).toEqual(["first", "second"]);
});

test("a field that the app takes away while an agent fills it sends nothing more", async () => {
  const [shown, setShown] = createSignal(true);
  const probe = await mount(() => (
    <Show when={shown()}>
      <library.TextInput
        label="Name"
        onInput={() => {
          setShown(false);
          flush();
        }}
      />
    </Show>
  ));
  const heard: string[] = [];
  probe.control.addEventListener("change", () => heard.push("change"));
  await probe.act("setValue", "Bo");
  expect(probe.host.querySelector("input")).toBeNull();
  expect(heard).toEqual([]);
});

test("an agent fills a ColorInput, which tells the app of the colour and takes back a text that is none unless fixOnBlur is off", async () => {
  const [fixes, setFixes] = createSignal(true);
  const heard: string[] = [];
  const probe = await mount(() => (
    <library.ColorInput
      label="Name"
      defaultValue="#ff0000"
      fixOnBlur={fixes()}
      onChange={(color) => heard.push(`change ${color}`)}
      onChangeEnd={(color) => heard.push(`end ${color}`)}
    />
  ));
  expect(probe.seen()).toMatchObject({ component: "input", label: "Name", value: "#ff0000" });

  expect((await probe.act("setValue", "#00ff00")).error).toBeUndefined();
  expect(heard).toEqual(["change #00ff00", "end #00ff00"]);

  expect((await probe.act("setValue", "sky")).ok).toBe(false);
  expect([probe.control.value, probe.seen()?.value]).toEqual(["#00ff00", "#00ff00"]);

  setFixes(false);
  flush();
  expect((await probe.act("setValue", "sky")).error).toBeUndefined();
  expect([probe.control.value, probe.seen()?.value]).toEqual(["sky", "sky"]);
});

test("an agent does not see a field outside AgentFields", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const agent = await createAgent();
  const dispose = render(
    () => (
      <>
        <library.TextInput label="Outside" />
        <AgentFields>
          <library.TextInput label="Inside" />
        </AgentFields>
      </>
    ),
    host,
  );
  open.push(() => {
    dispose();
    host.remove();
  });
  const seen = agent.snapshot().filter((entry) => entry.offPage !== true);
  expect(seen.map((entry) => entry.label)).toEqual(["Inside"]);
});
