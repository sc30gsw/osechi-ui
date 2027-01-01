import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Notification } = (await import("#/dist/index.js")) as typeof Library;

test("an icon in closeButtonProps and the children of loaderProps are created once, and a press on the close button creates no other", () => {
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
        closeButtonProps={{ icon: <Mark name="icon" /> }}
        loaderProps={{ children: <Mark name="loader" /> }}
      />
    ),
    container,
  );
  expect(created.toSorted(), "at the start").toEqual(["icon", "loader"]);
  container.querySelector("button")?.click();
  flush();
  expect(created, "after a press").toHaveLength(2);
  expect(container.querySelectorAll("i"), "on the page").toHaveLength(2);
  dispose();
  container.remove();
});
