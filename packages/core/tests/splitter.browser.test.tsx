import { createContext, createSignal, Errored, flush, For, Show, useContext } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import type { SplitterApi, SplitterPaneProps, SplitterProps } from "#/src/index.ts";
import { systemColor } from "#/spec/fixtures.ts";
import { atRest } from "#/tests/moments.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Splitter } = library;

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

const handlesIn = (host: Element) => host.querySelectorAll('[role="separator"]').length;

test("a pane that leaves takes its handle along, and the panes that stay keep what the user typed", () => {
  const [names, setNames] = createSignal(["files", "editor", "preview"]);
  using page = shown(() => (
    <Splitter>
      <For each={names()}>
        {(name) => (
          <Splitter.Pane defaultSize={30}>
            <input data-testid={name} />
          </Splitter.Pane>
        )}
      </For>
    </Splitter>
  ));
  const editor = page.get("editor") as HTMLInputElement;
  editor.value = "a draft";
  editor.focus();

  setNames(["editor", "preview"]);
  flush();

  expect(page.find("files")).toBeNull();
  expect(handlesIn(page.host)).toBe(1);
  expect(page.get("editor")).toBe(editor);
  expect(document.activeElement).toBe(editor);
});

test("a pane added later gets its default size, and a handle before it", () => {
  const [more, setMore] = createSignal(false);
  using page = shown(() => (
    <Splitter w={402}>
      <Splitter.Pane defaultSize={50}>Files</Splitter.Pane>
      <Splitter.Pane defaultSize={25}>Editor</Splitter.Pane>
      <Show when={more()}>
        <Splitter.Pane defaultSize={25} data-testid="preview">
          Preview
        </Splitter.Pane>
      </Show>
    </Splitter>
  ));
  expect(handlesIn(page.host)).toBe(1);

  setMore(true);
  flush();

  expect(handlesIn(page.host)).toBe(2);
  expect(page.get("preview").getBoundingClientRect().width).toBe(100);
});

const Team = createContext("nobody");

const TeamName = () => <b data-testid="team">{useContext(Team)}</b>;

test("a pane inside a component or a context of the app works, and its content reads that context", () => {
  const Editor = () => (
    <Splitter.Pane defaultSize={50}>
      <TeamName />
    </Splitter.Pane>
  );
  using page = shown(() => (
    <Splitter>
      <Splitter.Pane defaultSize={50}>Files</Splitter.Pane>
      <Team value="docs">
        <Editor />
      </Team>
    </Splitter>
  ));

  expect(handlesIn(page.host)).toBe(1);
  expect(page.get("team").textContent).toBe("docs");
});

test("a splitter in a pane resizes alone", () => {
  let inner: SplitterApi | undefined;
  using page = shown(() => (
    <Splitter w={401}>
      <Splitter.Pane defaultSize={50} data-testid="outer">
        <Splitter orientation="vertical" h={201} splitterRef={(given) => (inner = given)}>
          <Splitter.Pane defaultSize={50} data-testid="top">
            Top
          </Splitter.Pane>
          <Splitter.Pane defaultSize={50}>Bottom</Splitter.Pane>
        </Splitter>
      </Splitter.Pane>
      <Splitter.Pane defaultSize={50}>Editor</Splitter.Pane>
    </Splitter>
  ));

  inner?.setSizes([75, 25]);
  flush();

  expect(page.get("top").getBoundingClientRect().height).toBe(150);
  expect(page.get("outer").getBoundingClientRect().width).toBe(200);
});

test("splitterRef can write the functions it is given to a signal", () => {
  const [splitter, setSplitter] = createSignal<SplitterApi>();
  using _page = shown(() => (
    <Splitter splitterRef={(given) => setSplitter(() => given)}>
      <Splitter.Pane defaultSize={30}>Files</Splitter.Pane>
      <Splitter.Pane defaultSize={70}>Editor</Splitter.Pane>
    </Splitter>
  ));

  expect(splitter()?.sizes()).toEqual([30, 70]);
});

test("a collapsed pane takes no room, whatever its padding, and gets the padding back when it opens", () => {
  let api: SplitterApi | undefined;
  using page = shown(() => (
    <Splitter w={401} splitterRef={(splitter) => (api = splitter)}>
      <Splitter.Pane defaultSize={50} collapsible p={12} data-testid="files">
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={50}>Editor</Splitter.Pane>
    </Splitter>
  ));
  const width = () => page.get("files").getBoundingClientRect().width;

  api?.collapse(0);
  flush();
  expect(width()).toBe(0);

  api?.expand(0);
  flush();
  expect(width()).toBeCloseTo(200, 0);
  expect(getComputedStyle(page.get("files")).paddingInlineStart).toBe("12px");
});

test("the thumb and the app's icon in it stay the same elements while a line is moved, so that a double click reaches them", () => {
  using page = shown(() => (
    <Splitter handleIcon={() => <i data-testid="icon" />}>
      <Splitter.Pane defaultSize={50}>Files</Splitter.Pane>
      <Splitter.Pane defaultSize={50}>Editor</Splitter.Pane>
    </Splitter>
  ));
  const icon = page.get("icon");
  const line = page.host.querySelector<HTMLElement>('[role="separator"]');

  line?.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }));
  flush();

  expect(line?.ariaValueNow).toBe("51");
  expect(page.get("icon")).toBe(icon);
});

test("a pane whose content throws gives way to the pane of the Errored around it, and is drawn once", () => {
  const drawn = vi.fn();
  const Broken = () => {
    drawn();
    if (drawn.mock.calls.length > 20) return null;
    throw new Error("broken");
  };
  using page = shown(() => (
    <Splitter>
      <Splitter.Pane defaultSize={50}>Files</Splitter.Pane>
      <Errored
        fallback={
          <Splitter.Pane defaultSize={50} data-testid="fallback">
            Could not draw
          </Splitter.Pane>
        }
      >
        <Splitter.Pane defaultSize={50}>
          <Broken />
        </Splitter.Pane>
      </Errored>
    </Splitter>
  ));

  expect(page.get("fallback").textContent).toBe("Could not draw");
  expect(handlesIn(page.host)).toBe(1);
  expect(drawn).toHaveBeenCalledTimes(1);
});

test.for([
  { "padding-left": "20px" },
  { "padding-inline": "20px" },
  { padding: "20px" },
  "padding-left: 20px",
])("a pane has the padding of its own style %o again after it was collapsed", (style) => {
  const held: { splitter?: SplitterApi } = {};
  using page = shown(() => (
    <Splitter splitterRef={(splitter) => (held.splitter = splitter)}>
      <Splitter.Pane collapsible defaultSize={50} data-testid="files" style={style} />
      <Splitter.Pane defaultSize={50} />
    </Splitter>
  ));
  const padding = () => getComputedStyle(page.get("files")).paddingLeft;
  expect(padding()).toBe("20px");

  held.splitter?.collapse(0);
  flush();
  expect(padding()).toBe("0px");
  held.splitter?.expand(0);
  flush();

  expect(padding()).toBe("20px");
});

test("a handle whose given aria-label is undefined takes the name of the pane before it", () => {
  using page = shown(() => (
    <Splitter
      attributes={{ pane: { "aria-label": "Files" } }}
      getHandleProps={() => ({ "aria-label": undefined })}
    >
      <Splitter.Pane defaultSize={50} />
      <Splitter.Pane defaultSize={50} />
    </Splitter>
  ));

  expect(page.host.querySelector('[role="separator"]')?.getAttribute("aria-label")).toBe("Files");
});

test.for<[string, SplitterProps, Partial<SplitterPaneProps>]>([
  ["its own prop", {}, { inert: "" }],
  ["its attributes", {}, { attributes: { root: { inert: true } } }],
  ["the attributes of the splitter", { attributes: { pane: { inert: true } } }, {}],
])("a pane made inert through %s stays inert", ([, splitter, pane]) => {
  using page = shown(() => (
    <Splitter {...splitter}>
      <Splitter.Pane defaultSize={50} {...pane} data-testid="files" />
      <Splitter.Pane defaultSize={50} />
    </Splitter>
  ));

  expect(page.get("files")).toHaveProperty("inert", true);
});

test("an icon that throws gives way to the Errored around the splitter, and is asked for once", () => {
  const drawn = vi.fn();
  using page = shown(() => (
    <Errored fallback={<b data-testid="fallback">Could not draw</b>}>
      <Splitter
        handleIcon={() => {
          drawn();
          if (drawn.mock.calls.length > 20) return null;
          throw new Error("broken");
        }}
      >
        <Splitter.Pane defaultSize={50} />
        <Splitter.Pane defaultSize={50} />
      </Splitter>
    </Errored>
  ));

  expect(page.get("fallback").textContent).toBe("Could not draw");
  expect(drawn).toHaveBeenCalledTimes(1);
});

test("splitterRef can read the sizes and change them as it is called", () => {
  const read = vi.fn();
  using page = shown(() => (
    <Splitter
      w={401}
      splitterRef={(splitter) => {
        read(splitter.sizes(), splitter.collapsed());
        splitter.setSizes([25, 75]);
      }}
    >
      <Splitter.Pane defaultSize={50} data-testid="files" />
      <Splitter.Pane defaultSize={50} />
    </Splitter>
  ));

  expect(read).toHaveBeenCalledExactlyOnceWith([50, 50], [false, false]);
  expect(page.get("files").getBoundingClientRect().width).toBe(100);
});

const twoPanes = (props: SplitterProps = {}) =>
  shown(() => (
    <Splitter w={401} h={200} {...props}>
      <Splitter.Pane defaultSize={50} aria-label="Files">
        Files
      </Splitter.Pane>
      <Splitter.Pane defaultSize={50}>Editor</Splitter.Pane>
    </Splitter>
  ));

const lineAndBar = (host: Element) => {
  const line = host.querySelector<HTMLElement>(".osechi-Splitter-handle");
  const bar = host.querySelector(".osechi-Splitter-thumb");
  if (line === null || bar === null) throw new Error("no line");
  return {
    line,
    colours: () => [getComputedStyle(line).backgroundColor, getComputedStyle(bar).color],
  };
};

test("the bar takes the colour of text while the pointer is anywhere over its line, and the line gets darker", async () => {
  await userEvent.unhover(document.body);
  using page = twoPanes();
  const { line, colours } = lineAndBar(page.host);
  const [restingLine] = colours();
  const text = document.createElement("i");
  text.style.color = "var(--osechi-color-text)";
  page.host.append(text);

  await userEvent.hover(line, { position: { x: 0, y: 10 } });

  await expect.poll(() => colours()[1]).toBe(getComputedStyle(text).color);
  await expect.poll(() => colours()[0]).not.toBe(restingLine);
});

test("with forced colours the line keeps the system's colour for text under the pointer", async () => {
  await commands.emulateForcedColors(true);
  try {
    using page = twoPanes();
    const { line, colours } = lineAndBar(page.host);
    await userEvent.hover(line, { position: { x: 0, y: 10 } });
    await atRest();
    expect(colours()[0]).toBe(systemColor("CanvasText"));
  } finally {
    await commands.emulateForcedColors(false);
  }
});

test.for<[NonNullable<SplitterProps["orientation"]>, number, number]>([
  ["horizontal", 8, 48],
  ["vertical", 48, 8],
])("the bar of a %s splitter grows with the theme's scale", ([orientation, width, height]) => {
  using page = twoPanes({ orientation });
  page.host.style.setProperty("--osechi-scale", "2");

  expect(page.host.querySelector("svg")?.getBoundingClientRect()).toMatchObject({ width, height });
});
