import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Notification } = (await import("#/dist/index.js")) as typeof Library;

test("the children of actionProps, an icon in closeButtonProps and the children of loaderProps are created once, and a press on each button creates no other", () => {
  const created: string[] = [];
  const Mark = (props: { name: string }) => {
    created.push(props.name);
    return <i>{props.name}</i>;
  };
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <Notification
        loading
        actionProps={{
          get children() {
            return <Mark name="action" />;
          },
        }}
        closeButtonProps={{ icon: <Mark name="icon" /> }}
        loaderProps={{ children: <Mark name="loader" /> }}
      />
    ),
    container,
  );
  expect(created.toSorted(), "at the start").toEqual(["action", "icon", "loader"]);
  for (const button of container.querySelectorAll("button")) button.click();
  flush();
  expect(created, "after the presses").toHaveLength(3);
  expect(container.querySelectorAll("i"), "on the page").toHaveLength(3);
  dispose();
  container.remove();
});

const fieldIn = (container: HTMLElement) => {
  const field = container.querySelector("input");
  if (field === null) throw new Error("The notification drew no field.");
  return field;
};

test("a field in the text keeps its element, what was typed and the focus, as an action comes and goes", () => {
  const container = document.body.appendChild(document.createElement("div"));
  const [label, setLabel] = createSignal<string>();
  const dispose = render(
    () => (
      <Notification title="Draft kept" actionProps={{ children: label() }}>
        <input aria-label="Name" />
      </Notification>
    ),
    container,
  );
  const field = fieldIn(container);
  field.value = "Kyoto";
  field.focus();
  for (const given of ["Undo", undefined, "Undo"]) {
    setLabel(given);
    flush();
    expect(container.querySelectorAll("button"), `a label of ${given}`).toHaveLength(given ? 2 : 1);
    expect(container.querySelector("input"), "the field").toBe(field);
    expect(field.value, "its text").toBe("Kyoto");
    expect(document.activeElement, `the focus with a label of ${given}`).toBe(field);
  }
  dispose();
  container.remove();
});

function heldBeside(labelOf: (saved: boolean) => string | undefined) {
  const container = document.body.appendChild(document.createElement("div"));
  const [saved, setSaved] = createSignal(false);
  const waiting: (() => void)[] = [];
  const Count = () => {
    const count = createMemo(() => {
      const text = saved() ? "1 saved" : "0 saved";
      return saved() ? new Promise<string>((land) => waiting.push(() => land(text))) : text;
    });
    return <output>{count()}</output>;
  };
  const dispose = render(
    () => (
      <>
        <Notification title="Draft kept" actionProps={{ children: labelOf(saved()) }}>
          <input aria-label="Name" />
        </Notification>
        <Loading>
          <Count />
        </Loading>
      </>
    ),
    container,
  );
  onTestFinished(() => {
    dispose();
    container.remove();
  });
  flush();
  return {
    container,
    save: (next: boolean) => {
      setSaved(next);
      flush();
    },
    land: () => {
      for (const land of waiting.splice(0)) land();
    },
    count: () => container.querySelector("output")?.textContent,
    buttons: () => container.querySelectorAll("button").length,
  };
}

test.for([
  ["comes", (saved: boolean) => (saved ? "Undo" : undefined), 1, 2],
  ["goes", (saved: boolean) => (saved ? undefined : "Undo"), 2, 1],
] as const)(
  "the text stays on the page with its focus while an action that %s waits for data elsewhere, and after the data lands",
  async ([, labelOf, before, after]) => {
    const { container, save, land, count, buttons } = heldBeside(labelOf);
    const field = fieldIn(container);
    field.focus();
    save(true);
    expect(count(), "the data is waited for").toBe("0 saved");
    expect(buttons(), "the buttons, held").toBe(before);
    expect(field.isConnected, "the text, held").toBe(true);
    expect(document.activeElement, "the focus, held").toBe(field);
    land();
    await expect.poll(count).toBe("1 saved");
    expect(buttons(), "the buttons, landed").toBe(after);
    expect(container.querySelector("input"), "the text, landed").toBe(field);
    expect(document.activeElement, "the focus, landed").toBe(field);
  },
);

test.for([
  ["came", (saved: boolean) => (saved ? "Undo" : undefined), 1],
  ["went", (saved: boolean) => (saved ? undefined : "Undo"), 2],
] as const)(
  "the text stays on the page with its focus when an action that %s is taken back before the data lands",
  async ([, labelOf, before]) => {
    const { container, save, land, count, buttons } = heldBeside(labelOf);
    const field = fieldIn(container);
    field.focus();
    save(true);
    save(false);
    land();
    await new Promise((resolve) => setTimeout(resolve));
    expect(count(), "the data").toBe("0 saved");
    expect(buttons(), "the buttons").toBe(before);
    expect(container.querySelector("input"), "the text").toBe(field);
    expect(document.activeElement, "the focus").toBe(field);
  },
);
