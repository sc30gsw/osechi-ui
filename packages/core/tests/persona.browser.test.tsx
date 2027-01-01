import { type JSX, render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Persona } = (await import("#/dist/index.js")) as typeof Library;

function mounted(view: () => JSX.Element): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}

test("an element given as avatar is drawn in place of the picture", () => {
  const host = mounted(() => <Persona name="Ada" avatar={<b data-testid="own">Mine</b>} />);
  expect(host.querySelector(".osechi-Persona-avatarWrapper")?.textContent).toBe("Mine");
  expect(host.querySelector(".osechi-PersonaAvatar-root")).toBeNull();
});
