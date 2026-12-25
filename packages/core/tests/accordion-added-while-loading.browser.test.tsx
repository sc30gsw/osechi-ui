import { render } from "@solidjs/web";
import { createMemo, createSignal, Loading, Show } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Accordion } = (await import("#/dist/index.js")) as typeof Library;

const screenSettles = () => new Promise((resolve) => setTimeout(resolve, 50));

test.for(
  [true, false].flatMap((controlled) =>
    [true, false].map((keepMounted) => ({ controlled, keepMounted })),
  ),
)(
  "a press opens its item at once while a load holds the page, an item added a microtask before the load, controlled $controlled, keepMounted $keepMounted",
  async ({ controlled, keepMounted }) => {
    const host = document.createElement("div");
    document.body.append(host);
    const [value, setValue] = createSignal<string | null>("one");
    const [grown, setGrown] = createSignal(false);
    const [user, setUser] = createSignal("Aki");
    const load = Promise.withResolvers<string>();
    const mode = controlled
      ? {
          get value() {
            return value();
          },
        }
      : { defaultValue: "one" };
    const dispose = render(() => {
      const name = createMemo(() => (user() === "Aki" ? Promise.resolve("Aki") : load.promise));
      return (
        <Accordion
          {...mode}
          id="owned"
          keepMounted={keepMounted}
          transitionDuration={0}
          onChange={(next) => setValue(next)}
        >
          <Accordion.Item value="one">
            <Accordion.Control>One</Accordion.Control>
            <Accordion.Panel>
              <Loading fallback="Loading">{name()}</Loading>
            </Accordion.Panel>
          </Accordion.Item>
          <Accordion.Item value="two">
            <Accordion.Control>Two</Accordion.Control>
            <Accordion.Panel>Second</Accordion.Panel>
          </Accordion.Item>
          <Show when={grown()}>
            <Accordion.Item value="three">
              <Accordion.Control>Three</Accordion.Control>
              <Accordion.Panel>Third</Accordion.Panel>
            </Accordion.Item>
          </Show>
        </Accordion>
      );
    }, host);
    const open = () =>
      [...host.querySelectorAll('button[aria-expanded="true"]')].map(
        (control) => control.textContent,
      );
    try {
      await expect.poll(() => host.textContent).toContain("Aki");
      await screenSettles();
      setGrown(true);
      await Promise.resolve();
      setUser("Bea");
      await screenSettles();
      [...host.querySelectorAll("button")]
        .find((control) => control.textContent === "Two")
        ?.click();
      await expect.poll(open, { timeout: 1000 }).toEqual(["Two"]);
      load.resolve("Bea");
      await screenSettles();
      expect(open()).toEqual(["Two"]);
    } finally {
      dispose();
      host.remove();
    }
  },
);
