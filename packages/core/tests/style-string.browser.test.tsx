import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Accordion, Collapse } = (await import("#/dist/index.js")) as typeof Library;

const stylesheet = document.createElement("link");
stylesheet.rel = "stylesheet";
stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
await new Promise((loaded, failed) => {
  stylesheet.addEventListener("load", loaded);
  stylesheet.addEventListener("error", () => failed(new Error(`${stylesheet.href} did not load.`)));
  document.head.append(stylesheet);
});

const duration = 300;
const contentSize = 120;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type Style = Library.CollapseProps["style"];

const styles: [name: string, style: Style][] = [
  ["a string", "color: rgb(1, 2, 3)"],
  ["a list that holds a string", [{ color: "rgb(1, 2, 3)" }, "margin: 0"]],
];

function mounted(view: () => unknown) {
  const host = document.createElement("div");
  document.body.append(host);
  const dispose = render(view as never, host);
  return {
    host,
    [Symbol.dispose]() {
      dispose();
      host.remove();
    },
  };
}

test.each(styles)(
  "a Collapse whose style is %s is partway open a third into its transition and keeps the measured height",
  async (_, style) => {
    const [shown, setShown] = createSignal(false);
    using page = mounted(() => (
      <Collapse
        expanded={shown()}
        transitionDuration={duration}
        transitionTimingFunction="linear"
        style={style}
      >
        <div style={{ height: `${contentSize}px` }}>Content</div>
      </Collapse>
    ));
    const root = page.host.firstElementChild as HTMLElement;
    setShown(true);
    flush();
    await wait(duration / 3);
    expect({
      measure: root.style.getPropertyValue("--collapsible-panel-height"),
      partway: Number.parseFloat(getComputedStyle(root).height) < contentSize,
      color: root.style.color,
    }).toEqual({ measure: `${contentSize}px`, partway: true, color: "rgb(1, 2, 3)" });
  },
);

test.each(styles)(
  "an Accordion.Panel whose style is %s is partway open a third into its transition and keeps the measured height",
  async (_, style) => {
    using page = mounted(() => (
      <Accordion transitionDuration={duration}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel style={style}>
            <div style={{ height: `${contentSize}px` }}>Content</div>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ));
    (page.host.querySelector("button") as HTMLButtonElement).click();
    flush();
    await wait(duration / 3);
    const panel = page.host.querySelector<HTMLElement>('[role="region"]') as HTMLElement;
    const measure = panel.style.getPropertyValue("--accordion-panel-height");
    expect({
      measured: measure,
      partway: Number.parseFloat(getComputedStyle(panel).height) < Number.parseFloat(measure),
      color: panel.style.color,
    }).toEqual({ measured: expect.stringMatching(/px$/), partway: true, color: "rgb(1, 2, 3)" });
  },
);
