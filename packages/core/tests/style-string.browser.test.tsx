import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { page as browserPage } from "vite-plus/test/browser";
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

test("a Collapse keeps growing from where it is when its string style changes partway through its transition", async () => {
  const [shown, setShown] = createSignal(false);
  const [color, setColor] = createSignal("rgb(1, 2, 3)");
  using page = mounted(() => (
    <Collapse
      expanded={shown()}
      transitionDuration={duration * 2}
      transitionTimingFunction="linear"
      style={`color: ${color()}`}
    >
      <div style={{ height: `${contentSize}px` }}>Content</div>
    </Collapse>
  ));
  const root = page.host.firstElementChild as HTMLElement;
  setShown(true);
  flush();
  await wait(duration / 2);
  setColor("rgb(4, 5, 6)");
  flush();
  await new Promise(requestAnimationFrame);
  const height = root.getBoundingClientRect().height;
  expect(height, "just after the change").toBeGreaterThan(0);
  expect(height, "just after the change").toBeLessThan(contentSize);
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
        <Tabs.Indicator data-indicator="" style={`color: ${color()}`} />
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

type Given = Library.CollapseProps["style"];

const measuredRoots: [name: string, measure: string, view: (style: () => Given) => unknown][] = [
  [
    "Collapse",
    "--collapsible-panel-height",
    (style) => (
      <Collapse expanded data-root="" style={style()}>
        Content
      </Collapse>
    ),
  ],
  [
    "Accordion.Panel",
    "--accordion-panel-height",
    (style) => (
      <Accordion defaultValue="a">
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel data-root="" style={style()}>
            Content
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
  ],
  [
    "Tabs.Indicator",
    "--active-tab-width",
    (style) => (
      <Tabs defaultValue="a">
        <Tabs.List>
          <Tabs.Tab value="a">A</Tabs.Tab>
          <Tabs.Indicator data-root="" style={style()} />
        </Tabs.List>
      </Tabs>
    ),
  ],
];

const rootIn = (host: HTMLElement) => host.querySelector<HTMLElement>("[data-root]") as HTMLElement;

test.each(measuredRoots)(
  "a string style on %s that repeats a property keeps the value the engine takes, as a plain element does",
  { tags: ["rule:measured-size-survives-style"] },
  (_, _measure, view) => {
    const style = "width: 40px; width: -not-a-width; color: rgb(1, 2, 3) !important";
    using page = mounted(() => view(() => style));
    const { width, color } = rootIn(page.host).style;
    expect({
      width,
      color,
      priority: rootIn(page.host).style.getPropertyPriority("color"),
    }).toEqual({ width: "40px", color: "rgb(1, 2, 3)", priority: "important" });
  },
);

test.each(measuredRoots)(
  "a string style on %s whose shorthand changes keeps the longhand written after it",
  (_, _measure, view) => {
    const [wide, setWide] = createSignal(false);
    using page = mounted(() => view(() => `padding: ${wide() ? 20 : 4}px; padding-left: 10px`));
    setWide(true);
    flush();
    const { paddingTop, paddingLeft } = getComputedStyle(rootIn(page.host));
    expect({ paddingTop, paddingLeft }).toEqual({ paddingTop: "20px", paddingLeft: "10px" });
  },
);

test.each(measuredRoots)(
  "%s keeps its measured size when its style goes from a string to an object, to none and back. It does not cover a part that is first measured after its first render",
  { tags: ["rule:measured-size-survives-style"] },
  async (_, measure, view) => {
    const [style, setStyle] = createSignal<Given>("color: rgb(1, 2, 3)");
    using page = mounted(() => view(style));
    const root = rootIn(page.host);
    const measured = () => root.style.getPropertyValue(measure);
    await expect.poll(measured).not.toBe("");
    const before = measured();
    for (const [next, color] of [
      [{ color: "rgb(4, 5, 6)" }, "rgb(4, 5, 6)"],
      [undefined, ""],
      ["color: rgb(7, 8, 9)", "rgb(7, 8, 9)"],
      [undefined, ""],
    ] as const) {
      setStyle(() => next);
      flush();
      expect({ measured: measured(), color: root.style.color }).toEqual({
        measured: before,
        color,
      });
    }
  },
);

test(
  "a string style held back by a pending read while a Collapse expands leaves it as tall as its content once the read answers",
  { tags: ["rule:measured-size-survives-style"] },
  async () => {
    const [shown, setShown] = createSignal(false);
    const [query, setQuery] = createSignal(0);
    let answer = () => {};
    const Answer = () => {
      const answered = createMemo(async () => {
        const asked = query();
        if (asked > 0) await new Promise<void>((resolve) => (answer = resolve));
        return asked;
      });
      return <p>{answered()}</p>;
    };
    using page = mounted(() => (
      <Loading fallback="Loading">
        <Collapse
          data-root=""
          expanded={shown()}
          transitionDuration={duration}
          style={`color: rgb(${query()}, 2, 3)`}
        >
          <div data-content="" style={{ height: `${contentSize}px` }}>
            Content
          </div>
        </Collapse>
        <Answer />
      </Loading>
    ));
    await expect.poll(() => page.host.querySelector("p")?.textContent).toBe("0");
    const root = rootIn(page.host);
    const measured = () => root.style.getPropertyValue("--collapsible-panel-height");
    setShown(true);
    flush();
    await expect.poll(measured).toBe(`${contentSize}px`);
    setQuery(1);
    flush();
    expect(root.style.color, "held back").toBe("rgb(0, 2, 3)");
    await expect.poll(measured).toBe("auto");
    answer();
    await expect.poll(() => root.style.color).toBe("rgb(1, 2, 3)");
    const content = page.host.querySelector<HTMLElement>("[data-content]") as HTMLElement;
    content.style.height = `${contentSize * 2}px`;
    expect(getComputedStyle(root).height).toBe(`${contentSize * 2}px`);
  },
);

const hiddenByTheCaller: [name: string, given: Partial<Library.CollapseProps>][] = [
  ["hiddenFrom", { hiddenFrom: "xs" }],
  ["lightHidden", { lightHidden: true }],
  ['display="none"', { display: "none" }],
  ["a responsive display", { display: { base: "none" } }],
  ["an object style", { style: { display: "none" } }],
  ["a string style", { style: "display: none" }],
];

test.each(hiddenByTheCaller)(
  "a Collapse that %s hides stays hidden while it expands and once it has",
  async (_, given) => {
    const { innerWidth, innerHeight } = window;
    await browserPage.viewport(1000, innerHeight);
    onTestFinished(() => browserPage.viewport(innerWidth, innerHeight));
    const [shown, setShown] = createSignal(false);
    const ends: string[] = [];
    using page = mounted(() => (
      <Collapse
        expanded={shown()}
        transitionDuration={duration}
        onTransitionEnd={() => ends.push("end")}
        {...given}
      >
        <div data-content="">Content</div>
      </Collapse>
    ));
    const content = page.host.querySelector<HTMLElement>("[data-content]") as HTMLElement;
    const seen: boolean[] = [];
    setShown(true);
    flush();
    seen.push(content.checkVisibility());
    await wait(duration / 3);
    seen.push(content.checkVisibility());
    await expect.poll(() => ends).toEqual(["end"]);
    seen.push(content.checkVisibility());
    expect(seen).toEqual([false, false, false]);
  },
);

const flexStyles: [name: string, style: Style][] = [
  ["an object", { display: "flex" }],
  ["a string", "display: flex"],
  ["a string marked important", "display: flex !important"],
];

for (const keepMountedMode of ["activity", "display-none"] as const) {
  test.each(flexStyles)(
    `a horizontal Collapse with keepMountedMode="${keepMountedMode}" whose display: flex is %s is a block while it expands, a flex row after, and hidden once collapsed`,
    async (_, style) => {
      const [shown, setShown] = createSignal(false);
      const ends: string[] = [];
      using page = mounted(() => (
        <Collapse
          expanded={shown()}
          orientation="horizontal"
          keepMountedMode={keepMountedMode}
          transitionDuration={duration}
          onTransitionEnd={() => ends.push("end")}
          style={style}
        >
          <button data-content="" style={{ height: "40px", width: `${contentSize}px` }}>
            Content
          </button>
        </Collapse>
      ));
      page.host.style.display = "flex";
      const root = page.host.firstElementChild as HTMLElement;
      const button = page.host.querySelector("button") as HTMLButtonElement;
      const look = () => {
        const { left, top } = button.getBoundingClientRect();
        button.focus();
        const focused = document.activeElement === button;
        button.blur();
        return {
          visible: button.checkVisibility(),
          clickable: document.elementFromPoint(left + 5, top + 5) === button,
          focused,
        };
      };
      const hidden = { visible: false, clickable: false, focused: false };
      expect(look(), "collapsed from the first render").toEqual(hidden);

      setShown(true);
      flush();
      await wait(duration / 3);
      const width = root.getBoundingClientRect().width;
      expect(getComputedStyle(root).display, "while it expands").toBe("block");
      expect(width, "partway").toBeGreaterThan(0);
      expect(width, "partway").toBeLessThan(contentSize);
      await expect.poll(() => ends).toEqual(["end"]);
      expect(getComputedStyle(root).display, "expanded").toBe("flex");
      expect(look(), "expanded").toEqual({ visible: true, clickable: true, focused: true });

      setShown(false);
      flush();
      expect(getComputedStyle(root).display, "while it collapses").toBe("flex");
      await expect.poll(() => ends).toEqual(["end", "end"]);
      expect(look(), "collapsed").toEqual(hidden);
    },
  );
}

test.each(["flex !important", "flexx"])(
  "a Collapse whose object style gives display: %s, which the engine refuses, hides its content once it has expanded and collapsed",
  async (display) => {
    const [shown, setShown] = createSignal(false);
    const ends: string[] = [];
    using page = mounted(() => (
      <Collapse
        expanded={shown()}
        transitionDuration={duration}
        onTransitionEnd={() => ends.push("end")}
        style={{ display }}
      >
        <button>Content</button>
      </Collapse>
    ));
    const button = page.host.querySelector("button") as HTMLButtonElement;
    setShown(true);
    flush();
    await expect.poll(() => ends).toEqual(["end"]);
    expect(button.checkVisibility(), "expanded").toBe(true);
    setShown(false);
    flush();
    await expect.poll(() => ends).toEqual(["end", "end"]);
    expect(button.checkVisibility(), "collapsed").toBe(false);
    button.focus();
    expect(document.activeElement, "focus").not.toBe(button);
  },
);

test.each(["activity", "display-none"] as const)(
  'a closed Accordion.Panel with keepMountedMode="%s" hides its content whatever display its string style marks important',
  async (keepMountedMode) => {
    using page = mounted(() => (
      <Accordion transitionDuration={0} keepMountedMode={keepMountedMode}>
        <Accordion.Item value="a">
          <Accordion.Control>A</Accordion.Control>
          <Accordion.Panel style="color: red; Display: flex ! important; margin: 0 !important">
            <button data-content="">Content</button>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ));
    const [control, content] = [...page.host.querySelectorAll("button")] as [
      HTMLButtonElement,
      HTMLButtonElement,
    ];
    expect(content.checkVisibility(), "closed").toBe(false);
    control.click();
    await expect.poll(() => content.checkVisibility()).toBe(true);
    control.click();
    await expect.poll(() => content.checkVisibility()).toBe(false);
    content.focus();
    expect(document.activeElement, "focus").not.toBe(content);
  },
);
