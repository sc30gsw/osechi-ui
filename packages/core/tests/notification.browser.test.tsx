import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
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

test("the text keeps its elements, and a field in it what was typed, as an action comes and goes", () => {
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
  const field = container.querySelector("input");
  if (field === null) throw new Error("The notification drew no field.");
  field.value = "Kyoto";
  for (const given of ["Undo", undefined, "Undo"]) {
    setLabel(given);
    flush();
    expect(container.querySelectorAll("button"), `a label of ${given}`).toHaveLength(given ? 2 : 1);
    expect(container.querySelector("input"), "the field").toBe(field);
    expect(field.value, "its text").toBe("Kyoto");
  }
  dispose();
  container.remove();
});
