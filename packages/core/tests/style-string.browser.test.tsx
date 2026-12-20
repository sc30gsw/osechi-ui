import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { Accordion, Collapse, Tabs } = (await import("#/dist/index.js")) as typeof Library;

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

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

type Style = Library.CollapseProps["style"] | string | readonly (object | string)[];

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
        style={style as never}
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
          <Accordion.Panel style={style as never}>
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

test("a Collapse keeps the measured height when its string style changes partway through its transition", async () => {
  const [shown, setShown] = createSignal(false);
  const [color, setColor] = createSignal("rgb(1, 2, 3)");
  using page = mounted(() => (
    <Collapse expanded={shown()} transitionDuration={duration} style={`color: ${color()}` as never}>
      <div style={{ height: `${contentSize}px` }}>Content</div>
    </Collapse>
  ));
  const root = page.host.firstElementChild as HTMLElement;
  setShown(true);
  flush();
  await wait(duration / 5);
  setColor("rgb(4, 5, 6)");
  flush();
  expect({
    measure: root.style.getPropertyValue("--collapsible-panel-height"),
    color: root.style.color,
  }).toEqual({ measure: `${contentSize}px`, color: "rgb(4, 5, 6)" });
});

test("a Tabs.Indicator keeps the measured tab size when its string style changes", async () => {
  const [color, setColor] = createSignal("rgb(1, 2, 3)");
  using page = mounted(() => (
    <Tabs defaultValue="a">
      <Tabs.List>
        <Tabs.Tab value="a">A</Tabs.Tab>
        <Tabs.Tab value="b">B</Tabs.Tab>
        <Tabs.Indicator data-indicator="" style={`color: ${color()}` as never} />
      </Tabs.List>
    </Tabs>
  ));
  const indicator = page.host.querySelector<HTMLElement>("[data-indicator]") as HTMLElement;
  await expect.poll(() => indicator.style.getPropertyValue("--active-tab-width")).toMatch(/px$/);
  const measured = indicator.style.getPropertyValue("--active-tab-width");
  setColor("rgb(4, 5, 6)");
  flush();
  expect({
    measure: indicator.style.getPropertyValue("--active-tab-width"),
    color: indicator.style.color,
  }).toEqual({ measure: measured, color: "rgb(4, 5, 6)" });
});

test("a Collapse whose string style changes a shorthand resets the longhand the string gives after it, as an object style does", () => {
  const [wide, setWide] = createSignal(false);
  const padding = () => `${wide() ? 20 : 4}px`;
  using page = mounted(() => (
    <>
      <Collapse expanded style={`padding: ${padding()}; padding-left: 10px` as never}>
        x
      </Collapse>
      <Collapse expanded style={{ padding: padding(), "padding-left": "10px" }}>
        x
      </Collapse>
    </>
  ));
  setWide(true);
  flush();
  const [string, object] = [...page.host.children].map(
    (root) => getComputedStyle(root).paddingLeft,
  );
  expect({ string, object }).toEqual({ string: "20px", object: "20px" });
});
