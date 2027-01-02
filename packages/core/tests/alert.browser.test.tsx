import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Alert } = (await import("#/dist/index.js")) as typeof Library;

test("an icon in closeButtonProps is created once, and a press on the close button creates no other", () => {
  let created = 0;
  const Icon = () => {
    created += 1;
    return <i>x</i>;
  };
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => <Alert withCloseButton closeButtonProps={{ icon: <Icon /> }} />,
    container,
  );
  expect(created, "at the start").toBe(1);
  container.querySelector("button")?.click();
  flush();
  expect(created, "after a press").toBe(1);
  expect(container.querySelectorAll("i"), "on the page").toHaveLength(1);
  dispose();
  container.remove();
});

test("an icon in closeButtonProps is not created while there is no close button", () => {
  let created = 0;
  const Icon = () => {
    created += 1;
    return <i>x</i>;
  };
  const container = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Alert closeButtonProps={{ icon: <Icon /> }} />, container);
  flush();
  expect(created).toBe(0);
  dispose();
  container.remove();
});
