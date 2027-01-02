import { expect } from "vite-plus/test";
import { computed, unbuilt, soon } from "#/spec/fixtures.ts";
import type {
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { expectStyleProps, layoutStatuses, stylePropCases } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "collapseThreshold",
    "collapsible",
    "defaultSize",
    "getHandleProps",
    "handleColor",
    "handleIcon",
    "handleVariant",
    "lineSize",
    "max",
    "min",
    "onCollapseChange",
    "onResizeEnd",
    "onResizeStart",
    "onSizeChange",
    "orientation",
    "redistribute",
    "resetOnDoubleClick",
    "shiftStep",
    "sizes",
    "splitterRef",
    "step",
    "withHandle",
  ],
  parts: ["root", "pane", "handle", "thumb"],
  variables: ["--splitter-line-size", "--splitter-handle-color"],
  exports: ["SplitterPane", "Splitter.Pane"],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type SplitterProps = PropsOf<"Splitter">;
type SplitterApi = Parameters<NonNullable<SplitterProps["splitterRef"]>>[0];

const holds = { status: "holds" } as const;

const pane = (props: Props = {}, text = "Files"): Node<"SplitterPane"> =>
  unbuilt("SplitterPane", { defaultSize: 50, ...props }, text);

const space = { w: 401, h: 201 } as const;

const splitter = (
  props: Partial<SplitterProps> = {},
  panes: readonly Node<"SplitterPane">[] = [pane(), pane({}, "Editor")],
): Fixture => unbuilt("Splitter", { ...space, ...props }, panes);

const threePanes = (given: readonly Props[]) => given.map((props) => pane(props));

const at = { pane: { of: "SplitterPane", part: "root" }, handle: { part: "handle" } } as const;

type Seen = Pick<Rendered, "all">;

const handleOf = ({ all }: Seen, index = 0): HTMLElement => {
  const handle = all(at.handle)[index];
  if (handle === undefined) throw new Error(`the splitter has no handle ${index}`);
  return handle;
};

const widthsOf = ({ all }: Seen) =>
  all(at.pane).map((element) => Math.round(element.getBoundingClientRect().width));

const settled = () => new Promise((resolve) => setTimeout(resolve));
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

async function press(handle: HTMLElement, key: string, modifiers: KeyboardEventInit = {}) {
  handle.dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...modifiers }),
  );
  await settled();
}

async function doubleClick(handle: HTMLElement) {
  handle.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
  await settled();
}

const pointer = (type: string, clientX: number, clientY: number) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX,
    clientY,
    pointerId: 1,
  });

async function drag(handle: HTMLElement, by: number, whileHeld: () => void = () => undefined) {
  const { left, top } = handle.getBoundingClientRect();
  handle.dispatchEvent(pointer("pointerdown", left, top));
  document.dispatchEvent(pointer("pointermove", left + by, top));
  await nextFrame();
  whileHeld();
  document.dispatchEvent(pointer("pointerup", left + by, top));
  await settled();
}

const heard: string[] = [];
const say = (what: string) => heard.push(what);
const rounded = (sizes: readonly unknown[]) =>
  sizes.map((size) => (typeof size === "number" ? Math.round(size) : size)).join(" ");

const listening = {
  onSizeChange: (sizes) => say(`sizes ${rounded(sizes)}`),
  onResizeStart: (handle) => say(`start ${handle}`),
  onResizeEnd: (handle, sizes) => say(`end ${handle}: ${rounded(sizes)}`),
  onCollapseChange: (place, collapsed) => say(`pane ${place} ${collapsed ? "shut" : "open"}`),
} satisfies Partial<SplitterProps>;

let api: SplitterApi | undefined;

const entries: readonly Entry[] = [
  {
    ...holds,
    id: "Splitter.semantics.separators",
    says: "a separator stands between each two panes, names the pane before it, says its size and runs across the axis of the panes",
    about: "every part",
    fixture: splitter({}, [
      pane({ defaultSize: 20, "aria-label": "Files" }),
      pane({ defaultSize: 50, id: "editor" }),
      pane({ defaultSize: 30 }),
    ]),
    assert: async (rendered) => {
      const { all, axe, root } = rendered;
      expect(
        [...root.children].map((child) => child.getAttribute("role") ?? "pane"),
        "the order",
      ).toEqual(["pane", "separator", "pane", "separator", "pane"]);
      const [first, second] = [handleOf(rendered), handleOf(rendered, 1)];
      expect(first.getAttribute("aria-orientation"), "aria-orientation").toBe("vertical");
      expect(first.getAttribute("aria-valuenow"), "aria-valuenow").toBe("20");
      expect(first.getAttribute("aria-label"), "the name of the pane").toBe("Files");
      expect(first.getAttribute("aria-controls"), "aria-controls").toBe(all(at.pane)[0]?.id);
      expect(all(at.pane)[0]?.id, "an id of its own").not.toBe("");
      expect(second.getAttribute("aria-controls"), "a given id").toBe("editor");
      expect([first.tabIndex, second.tabIndex], "in the tab order").toEqual([0, 0]);
      expect(await axe(), "axe").toEqual([]);
    },
  },
  {
    ...holds,
    id: "Splitter.layout.orientation",
    says: "a horizontal splitter puts the panes side by side, and a vertical one stacks them, with its handles across",
    about: "prop orientation",
    fixture: splitter(),
    assert: (rendered) => {
      const { all, at: part, root, update } = rendered;
      const boxes = () => all(at.pane).map((element) => element.getBoundingClientRect());
      const marks = () =>
        [root, handleOf(rendered), part({ part: "thumb" })].map(
          (element) => element.dataset.orientation,
        );
      expect(widthsOf(rendered), "side by side").toEqual([200, 200]);
      expect(marks(), "horizontal unless given").toEqual(Array(3).fill("horizontal"));
      update({ orientation: "vertical" });
      expect(
        boxes().map(({ height }) => Math.round(height)),
        "stacked",
      ).toEqual([100, 100]);
      expect(handleOf(rendered).getAttribute("aria-orientation"), "its line").toBe("horizontal");
      expect(marks(), "vertical").toEqual(Array(3).fill("vertical"));
      expect(computed(handleOf(rendered), "cursor"), "the cursor").toBe("row-resize");
    },
  },
  {
    ...holds,
    id: "Splitter.sizes.units",
    says: "a pane in pixels or rem keeps its length, and the panes in percent share what is left",
    about: "prop defaultSize",
    fixture: splitter(
      { w: 402 },
      threePanes([{ defaultSize: "100px" }, { defaultSize: "5rem" }, { defaultSize: "50%" }]),
    ),
    assert: (rendered) => {
      expect(widthsOf(rendered), "at 402 pixels").toEqual([100, 80, 220]);
      rendered.update({ w: 502 });
      expect(widthsOf(rendered), "at 502 pixels").toEqual([100, 80, 320]);
    },
  },
  {
    ...holds,
    id: "Splitter.sizes.limits",
    says: "min and max of a pane hold the handle beside it at both ends",
    about: "prop min",
    fixture: splitter({}, [pane({ defaultSize: 30, min: 20, max: 60 }), pane({ defaultSize: 70 })]),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      await press(handle, "Home");
      expect(handle.getAttribute("aria-valuenow"), "Home").toBe("20");
      await press(handle, "End");
      expect(handle.getAttribute("aria-valuenow"), "End").toBe("60");
      expect(handle.getAttribute("aria-valuemin"), "aria-valuemin").toBe("20");
      expect(handle.getAttribute("aria-valuemax"), "aria-valuemax").toBe("60");
    },
  },
  {
    ...holds,
    id: "Splitter.sizes.max",
    says: "max of the second pane stops the first one before it is too small",
    about: "prop max",
    fixture: splitter({}, [pane(), pane({ max: 60 })]),
    assert: async (rendered) => {
      await press(handleOf(rendered), "Home");
      expect(widthsOf(rendered)).toEqual([160, 240]);
    },
  },
  {
    ...holds,
    id: "Splitter.drag.callbacks",
    says: "a drag resizes the panes and tells its start, each size and its end, and marks the handle and its thumb while it lasts",
    about: "prop onSizeChange",
    fixture: splitter(listening),
    assert: async (rendered) => {
      heard.length = 0;
      const handle = handleOf(rendered);
      const marked = () =>
        [handle, rendered.at({ part: "thumb" })].map((element) => element.dataset.active);
      await drag(handle, 40, () => expect(marked(), "during the drag").toEqual(["", ""]));
      expect(widthsOf(rendered), "the panes").toEqual([240, 160]);
      expect(heard).toEqual(["start 0", "sizes 60 40", "end 0: 60 40"]);
      expect(marked(), "after the drag").toEqual([undefined, undefined]);
    },
  },
  {
    ...holds,
    id: "Splitter.drag.start",
    says: "a press alone calls neither onResizeStart nor onResizeEnd",
    about: "prop onResizeStart",
    fixture: splitter(listening),
    assert: async (rendered) => {
      heard.length = 0;
      await drag(handleOf(rendered), 0);
      expect(heard).toEqual([]);
    },
  },
  {
    ...holds,
    id: "Splitter.drag.end",
    says: "onResizeEnd is called once for a drag, and not for a key",
    about: "prop onResizeEnd",
    fixture: splitter(listening),
    assert: async (rendered) => {
      heard.length = 0;
      await press(handleOf(rendered), "ArrowRight");
      expect(heard, "a key").toEqual(["sizes 51 49"]);
      await drag(handleOf(rendered), 8);
      expect(
        heard.filter((what) => what.startsWith("end")),
        "a drag",
      ).toEqual(["end 0: 53 47"]);
    },
  },
  {
    ...holds,
    id: "Splitter.sizes.controlled",
    says: "with sizes given, a resize asks for new ones and changes nothing until the app gives them",
    about: "prop sizes",
    fixture: splitter({ ...listening, sizes: [25, 75] }),
    assert: async (rendered) => {
      heard.length = 0;
      expect(widthsOf(rendered), "the given sizes").toEqual([100, 300]);
      await press(handleOf(rendered), "ArrowRight");
      expect(heard, "what it asks for").toEqual(["sizes 26 74"]);
      expect(widthsOf(rendered), "refused").toEqual([100, 300]);
      rendered.update({ sizes: [75, 25] });
      expect(widthsOf(rendered), "given").toEqual([300, 100]);
    },
  },
  {
    ...holds,
    id: "Splitter.keys.step",
    says: "an arrow moves a handle by step, 1 percent unless given, towards the arrow",
    about: "prop step",
    fixture: splitter(),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      const now = () => handle.getAttribute("aria-valuenow");
      await press(handle, "ArrowRight");
      expect(now(), "one step").toBe("51");
      rendered.update({ step: 5 });
      await press(handle, "ArrowLeft");
      expect(now(), "five back").toBe("46");
      rendered.update({ step: "40px" });
      await press(handle, "ArrowRight");
      expect(widthsOf(rendered), "forty pixels").toEqual([224, 176]);
    },
  },
  {
    ...holds,
    id: "Splitter.keys.shift-step",
    says: "an arrow with Shift moves a handle by shiftStep, 10 percent unless given",
    about: "prop shiftStep",
    fixture: splitter(),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      await press(handle, "ArrowRight", { shiftKey: true });
      expect(handle.getAttribute("aria-valuenow"), "ten").toBe("60");
      rendered.update({ shiftStep: 25 });
      await press(handle, "ArrowLeft", { shiftKey: true });
      expect(handle.getAttribute("aria-valuenow"), "twenty-five").toBe("35");
    },
  },
  {
    ...holds,
    id: "Splitter.keys.right-to-left",
    says: "in a page that runs right to left the first pane is on the right, and ArrowLeft grows it",
    about: "prop step",
    fixture: { ...splitter({ step: 10 }), pageDir: "rtl" },
    assert: async (rendered) => {
      const [first, second] = rendered
        .all(at.pane)
        .map((each) => each.getBoundingClientRect().left);
      expect(first ?? 0, "on the right").toBeGreaterThan(second ?? 0);
      await press(handleOf(rendered), "ArrowLeft");
      expect(widthsOf(rendered)).toEqual([240, 160]);
    },
  },
  {
    ...holds,
    id: "Splitter.collapse.enter",
    says: "Enter collapses the pane that is collapsible, takes its content out of reach, tells it, and opens it again at the size it had",
    about: "prop collapsible",
    fixture: splitter(listening, [
      pane({ defaultSize: 30, min: 10, collapsible: true }),
      pane({ defaultSize: 70 }),
    ]),
    assert: async (rendered) => {
      heard.length = 0;
      const first = rendered.at(at.pane);
      await press(handleOf(rendered), "Enter");
      expect(widthsOf(rendered), "shut").toEqual([0, 400]);
      expect(first.dataset.collapsed, "data-collapsed").toBe("");
      expect(first.inert, "inert").toBe(true);
      await press(handleOf(rendered), "Enter");
      expect(widthsOf(rendered), "open").toEqual([120, 280]);
      expect(first.dataset.collapsed, "data-collapsed").toBeUndefined();
      expect(first.inert, "inert").toBe(false);
      expect(heard).toEqual(["pane 0 shut", "sizes 0 100", "pane 0 open", "sizes 30 70"]);
    },
  },
  {
    ...holds,
    id: "Splitter.collapse.threshold",
    says: "a drag under collapseThreshold collapses the pane, and one above it stops at min",
    about: "prop collapseThreshold",
    fixture: splitter({}, [
      pane({ defaultSize: 30, min: 20, collapsible: true, collapseThreshold: 10 }),
      pane({ defaultSize: 70 }),
    ]),
    assert: async (rendered) => {
      await drag(handleOf(rendered), -60);
      expect(widthsOf(rendered), "15 percent").toEqual([80, 320]);
      await drag(handleOf(rendered), -60);
      expect(widthsOf(rendered), "5 percent").toEqual([0, 400]);
    },
  },
  {
    ...holds,
    id: "Splitter.collapse.told",
    says: "onCollapseChange tells what splitterRef collapses and expands, and not the sizes it sets",
    about: "prop onCollapseChange",
    fixture: splitter({ ...listening, splitterRef: (given) => (api = given) }, [
      pane({ min: 10, collapsible: true }),
      pane(),
    ]),
    assert: async () => {
      heard.length = 0;
      api?.collapse(0);
      await settled();
      api?.toggleCollapse(0);
      await settled();
      api?.setSizes([0, 100]);
      await settled();
      expect(heard).toEqual([
        "pane 0 shut",
        "sizes 0 100",
        "pane 0 open",
        "sizes 50 50",
        "sizes 0 100",
      ]);
    },
  },
  {
    ...holds,
    id: "Splitter.collapse.empty-pane",
    says: "a pane at size 0 that is not collapsible is inert, and not marked as collapsed",
    about: "part pane",
    fixture: splitter({}, [pane({ defaultSize: 0 }), pane({ defaultSize: 100 })]),
    assert: ({ at: part }) => {
      expect(part(at.pane).inert, "inert").toBe(true);
      expect(part(at.pane).dataset.collapsed, "data-collapsed").toBeUndefined();
    },
  },
  {
    ...holds,
    id: "Splitter.commands.ref",
    says: "splitterRef gets functions that read, set, collapse, expand and reset the sizes",
    about: "prop splitterRef",
    fixture: splitter({ splitterRef: (given) => (api = given) }, [
      pane({ defaultSize: 40, min: 10, collapsible: true }),
      pane({ defaultSize: 60 }),
    ]),
    assert: async (rendered) => {
      const after = async (run: (given: SplitterApi) => void) => {
        if (api === undefined) throw new Error("splitterRef was not called");
        run(api);
        await settled();
        return [widthsOf(rendered), api.sizes(), api.collapsed()];
      };
      expect(await after(({ setSizes }) => setSizes([70, 30])), "setSizes").toEqual([
        [280, 120],
        [70, 30],
        [false, false],
      ]);
      expect((await after(({ collapse }) => collapse(0)))[2], "collapse").toEqual([true, false]);
      expect((await after(({ expand }) => expand(0)))[1], "expand").toEqual([70, 30]);
      expect((await after(({ reset }) => reset(0)))[1], "reset").toEqual([40, 60]);
    },
  },
  {
    ...holds,
    id: "Splitter.reset.double-click",
    says: "a double click gives the two panes their default ratio, unless resetOnDoubleClick is false",
    about: "prop resetOnDoubleClick",
    fixture: splitter({ step: 10 }),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      await press(handle, "ArrowRight");
      await doubleClick(handle);
      expect(widthsOf(rendered), "reset").toEqual([200, 200]);
      rendered.update({ resetOnDoubleClick: false });
      await press(handle, "ArrowRight");
      await doubleClick(handle);
      expect(widthsOf(rendered), "kept").toEqual([240, 160]);
    },
  },
  {
    ...holds,
    id: "Splitter.sizes.redistribute",
    says: "only the neighbour gives room unless redistribute is given: nearest goes on to the pane behind it, equal takes the same from both, and a function decides itself",
    about: "prop redistribute",
    fixture: splitter(
      { w: 402, shiftStep: 15, splitterRef: (given) => (api = given) },
      threePanes([{ defaultSize: 40 }, { defaultSize: 30, min: 20 }, { defaultSize: 30, min: 10 }]),
    ),
    assert: async (rendered) => {
      const after = async (redistribute: SplitterProps["redistribute"]) => {
        api?.setSizes([40, 30, 30]);
        rendered.update({ redistribute });
        await press(handleOf(rendered), "ArrowRight", { shiftKey: true });
        return widthsOf(rendered);
      };
      expect(await after(undefined), "unless given").toEqual([200, 80, 120]);
      expect(await after(({ sizes }) => [sizes[0], 30, 30]), "a function").toEqual([160, 120, 120]);
      expect(await after("nearest"), "nearest").toEqual([220, 80, 100]);
      expect(await after("equal"), "equal").toEqual([220, 90, 90]);
    },
  },
  {
    ...holds,
    id: "Splitter.look.line-size",
    says: "lineSize is the thickness of the line, in pixels or as a length, and 1 pixel unless given",
    about: "prop lineSize",
    fixture: splitter(),
    assert: (rendered) => {
      const width = () => handleOf(rendered).getBoundingClientRect().width;
      expect(width(), "unless given").toBe(1);
      rendered.update({ lineSize: 8 });
      expect(width(), "8").toBe(8);
      rendered.update({ lineSize: "1rem" });
      expect(width(), "1rem").toBe(16);
      rendered.update({ orientation: "vertical" });
      expect(handleOf(rendered).getBoundingClientRect().height, "vertical").toBe(16);
    },
  },
  {
    ...holds,
    id: "Splitter.look.handle-color",
    says: "handleColor paints the line, and follows a new colour",
    about: "prop handleColor",
    fixture: splitter({ handleColor: "salmon" }),
    assert: async (rendered) => {
      const { update } = rendered;
      const colour = () => computed(handleOf(rendered), "background-color");
      expect(colour(), "salmon").toBe("rgb(250, 128, 114)");
      update({ handleColor: "rebeccapurple" });
      await soon(() => expect(colour(), "rebeccapurple").toBe("rgb(102, 51, 153)"));
    },
  },
  {
    ...holds,
    id: "Splitter.handle.thumb",
    says: "each handle draws a thumb unless withHandle is false, and getHandleProps decides for one handle",
    about: "prop withHandle",
    fixture: splitter({}, threePanes([{}, {}, {}])),
    assert: ({ all, update }) => {
      const thumbs = () => all({ part: "thumb" }).length;
      expect(thumbs(), "unless given").toBe(2);
      update({ withHandle: false });
      expect(thumbs(), "off").toBe(0);
      update({ getHandleProps: (index: number) => ({ withHandle: index === 1 }) });
      expect(all({ part: "handle" }).map(({ childElementCount }) => childElementCount)).toEqual([
        0, 1,
      ]);
    },
  },
  {
    ...holds,
    id: "Splitter.handle.variant",
    says: "handleVariant draws a bar unless given, in the colour of handleColor when there is one, or a raised thumb with dots, and an icon of the app takes the raised thumb",
    about: "prop handleVariant",
    fixture: splitter({ handleColor: "salmon" }),
    assert: (rendered) => {
      const { update } = rendered;
      const thumb = () => rendered.at({ part: "thumb" });
      const size = () => [computed(thumb(), "width"), computed(thumb(), "height")];
      expect([...size(), computed(thumb(), "color")], "unless given").toEqual([
        "4px",
        "24px",
        "rgb(250, 128, 114)",
      ]);
      update({ orientation: "vertical" });
      expect(size(), "turned").toEqual(["24px", "4px"]);
      update({ orientation: "horizontal", handleVariant: "dots" });
      expect(size(), "dots").toEqual(["12px", "60px"]);
      update({ handleVariant: "bar", handleIcon: "x" });
      expect([...size(), thumb().textContent], "an icon").toEqual(["12px", "60px", "x"]);
    },
  },
  {
    ...holds,
    id: "Splitter.handle.icon",
    says: "handleIcon takes the place of the bar or the dots, a function is called for each handle, and null draws nothing",
    about: "prop handleIcon",
    fixture: splitter({ handleVariant: "dots" }, threePanes([{}, {}, {}])),
    assert: ({ all, update }) => {
      const drawn = () => all({ part: "thumb" }).map(({ innerHTML }) => innerHTML);
      expect(
        drawn().every((markup) => markup.includes("<svg")),
        "dots",
      ).toBe(true);
      update({ handleIcon: "x" });
      expect(
        all({ part: "thumb" }).map(({ textContent }) => textContent),
        "text",
      ).toEqual(["x", "x"]);
      update({ handleIcon: () => document.createElement("b") });
      expect(
        drawn().every((markup) => markup.includes("<b>")),
        "a function",
      ).toBe(true);
      update({ handleIcon: null });
      expect(
        all({ part: "thumb" }).map(({ textContent }) => textContent),
        "null",
      ).toEqual(["", ""]);
    },
  },
  {
    ...holds,
    id: "Splitter.handle.props",
    says: "getHandleProps gives one handle its name, look, attributes and handlers, which run before the splitter's own",
    about: "prop getHandleProps",
    fixture: splitter(
      {
        onSizeChange: () => say("sizes"),
        getHandleProps: (index) =>
          index === 0
            ? {
                "aria-label": "Width of the files",
                class: "own",
                style: { opacity: "0.5" },
                mod: { quiet: true },
                onKeyDown: () => void say("key"),
                onPointerDown: () => void say("pointer"),
              }
            : {},
      },
      threePanes([{}, {}, {}]),
    ),
    assert: async (rendered) => {
      heard.length = 0;
      const [first, second] = [handleOf(rendered), handleOf(rendered, 1)];
      expect(first.getAttribute("aria-label"), "aria-label").toBe("Width of the files");
      expect(first.classList.contains("own"), "class").toBe(true);
      expect(computed(first, "opacity"), "style").toBe("0.5");
      expect(first.dataset.quiet, "mod").toBe("");
      expect(second.classList.contains("own"), "the other handle").toBe(false);
      await press(first, "ArrowRight");
      expect(heard, "onKeyDown first").toEqual(["key", "sizes"]);
      await drag(first, 20);
      expect(heard.slice(2), "onPointerDown too").toEqual(["pointer", "sizes"]);
    },
  },
  {
    ...holds,
    id: "Splitter.handle.prevented",
    says: "preventDefault in a handler of getHandleProps keeps the splitter from acting on that event",
    about: "part handle",
    fixture: splitter({
      getHandleProps: () => ({
        onKeyDown: (event) => event.preventDefault(),
        onPointerDown: (event) => event.preventDefault(),
      }),
    }),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      await press(handle, "ArrowRight");
      expect(widthsOf(rendered), "key").toEqual([200, 200]);
      await drag(handle, 20);
      expect(widthsOf(rendered), "pointer").toEqual([200, 200]);
    },
  },
  {
    ...holds,
    id: "Splitter.handle.disabled",
    says: "disabled of one handle takes it out of the tab order and off the pointer and the keys",
    about: "part handle",
    fixture: splitter({ getHandleProps: () => ({ disabled: true, tabindex: 0 }) }),
    assert: async (rendered) => {
      const handle = handleOf(rendered);
      expect(handle.tabIndex, "tabindex").toBe(-1);
      expect(handle.getAttribute("aria-disabled"), "aria-disabled").toBe("true");
      expect(handle.dataset.disabled, "data-disabled").toBe("");
      expect(computed(handle, "cursor"), "the cursor").toBe("default");
      rendered.update({ orientation: "vertical" });
      expect(computed(handle, "cursor"), "the cursor of a vertical one").toBe("default");
      rendered.update({ orientation: "horizontal" });
      await press(handle, "ArrowRight");
      await drag(handle, 40);
      expect(widthsOf(rendered)).toEqual([200, 200]);
    },
  },
  {
    ...holds,
    id: "Splitter.variable.splitter-line-size",
    says: "--splitter-line-size is the thickness of the line",
    about: "variable --splitter-line-size",
    fixture: splitter({ style: { "--splitter-line-size": "6px" } }),
    assert: (rendered) => {
      expect(handleOf(rendered).getBoundingClientRect().width).toBe(6);
    },
  },
  {
    ...holds,
    id: "Splitter.variable.splitter-handle-color",
    says: "--splitter-handle-color is the colour of the line",
    about: "variable --splitter-handle-color",
    fixture: splitter({ style: { "--splitter-handle-color": "salmon" } }),
    assert: (rendered) => {
      expect(computed(handleOf(rendered), "background-color")).toBe("rgb(250, 128, 114)");
    },
  },
  {
    ...holds,
    id: "Splitter.part.thumb",
    says: "the thumb lies over the panes and takes no room from them",
    about: "part thumb",
    fixture: splitter(),
    assert: (rendered) => {
      const { width, height } = rendered.at({ part: "thumb" }).getBoundingClientRect();
      expect([width, height], "its size").toEqual([4, 24]);
      expect(widthsOf(rendered), "the panes").toEqual([200, 200]);
    },
  },
  ...(["SplitterPane", "Splitter.Pane"] as const).map((name): Entry => ({
    ...holds,
    id: `Splitter.export.${name.replace(".", "-")}` as ContractId,
    says: `${name} is a <div>`,
    about: `export ${name}`,
    fixture: unbuilt("Splitter", {}, [unbuilt(name, { defaultSize: 50 })]),
    assert: ({ at: part }) => {
      expect(part(at.pane).localName).toBe("div");
    },
  })),
];

const statuses = { ...layoutStatuses, "static classes": "holds", renderRoot: undefined } as const;

const paneReference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const members = ["SplitterPane"] as const;

const paneStatuses = { ...statuses, vars: undefined, "static varsResolver": undefined } as const;

const paneSuite = memberSuite({
  component: "SplitterPane",
  id: (area) => `Splitter.pane-${area}` as ContractId,
  reference: paneReference,
  fixture: (props) => splitter({}, [pane(props)]),
  statuses: paneStatuses,
})
  .filter(({ id }) => id !== "Splitter.pane-style-props.sizes")
  .map((entry) => onMember("SplitterPane", members, entry));

const paneSizes: MemberEntry = {
  id: "Splitter.pane-style-props.sizes",
  says: "SplitterPane: the style props of size change their properties on the root, except the width of a pane beside another, which the splitter gives",
  about: "every part",
  fixture: splitter({}, [pane(), pane()]),
  assert: (rendered) => {
    const root = rendered.at(at.pane);
    const update = (props: Props) => rendered.update(props, 1);
    expectStyleProps(
      { root, update },
      stylePropCases.filter(([prop]) => ["miw", "maw", "h", "mih", "mah"].includes(prop)),
    );
    update({ w: 50 });
    expect(widthsOf(rendered)).toEqual([200, 200]);
  },
  status: "holds",
};

const paneCarries: MemberEntry = {
  id: "Splitter.members.styles-api",
  says: "Splitter: classes and styles reach its panes by name, and unstyled takes their look off and keeps their sizes",
  about: "every part",
  fixture: splitter({ classes: { pane: "a-pane" }, styles: { pane: { opacity: "0.3" } } }),
  assert: ({ at: part, update }) => {
    expect(part(at.pane).classList.contains("a-pane"), "classes.pane").toBe(true);
    expect(computed(part(at.pane), "opacity"), "styles.pane").toBe("0.3");
    update({ unstyled: true });
    expect(computed(part(at.pane), "overflow-x"), "unstyled").toBe("visible");
    expect(computed(part(at.pane), "flex-basis"), "its size").toBe("50%");
  },
  status: "holds",
};

export const splitterSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...memberSuite({
      component: "Splitter",
      id: (area) => `Splitter.${area}` as ContractId,
      reference,
      fixture: (props) => unbuilt("Splitter", props, [pane(), pane()]),
      statuses,
    }),
    ...paneSuite,
    paneSizes,
    outsideItsRoot("SplitterPane", "Splitter.Pane", "Splitter", "Splitter.pane-context.outside"),
    paneCarries,
  ],
};
