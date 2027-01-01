import { expect } from "vite-plus/test";
import { framesDrawn, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, FunctionEntry, FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createAppShellResize"],
} as const satisfies Reference;

type Options = Library.AppShellResizeOptions;
type Name = "navbar" | "aside" | "header" | "footer";

const about = "export createAppShellResize";
const holds = { about, status: "holds" } as const;
const names = ["navbar", "aside", "header", "footer"] as const;

const shell: Fixture = unbuilt(
  "AppShell",
  {
    transitionDuration: 0,
    header: { height: 60 },
    navbar: { width: 200, breakpoint: 100 },
    aside: { width: 150, breakpoint: 100 },
    footer: { height: 40 },
  },
  [
    unbuilt("AppShellHeader", {}, "Header"),
    unbuilt("AppShellNavbar", {}, "Navbar"),
    unbuilt("AppShellMain", {}, "Main"),
    unbuilt("AppShellAside", {}, "Aside"),
    unbuilt("AppShellFooter", {}, "Footer"),
  ],
);

const tags = { navbar: "nav", aside: "aside", header: "header", footer: "footer" } as const;

const pointer = (type: string, clientX: number, clientY: number, pointerId = 1) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    button: 0,
    clientX,
    clientY,
    pointerId,
  });

async function resizing(rendered: Rendered, options: Options) {
  const heard: string[] = [];
  const written = (sizes: object) =>
    Object.entries(sizes)
      .map(([name, size]) => `${name} ${Math.round(Number(size))}`)
      .join(" ");
  const { createAppShellResize } = rendered.exports as unknown as typeof Library;
  const resize = rendered.inside(() =>
    createAppShellResize({
      onResize: (sizes) => void heard.push(`resize ${written(sizes)}`),
      onResizeEnd: (sizes) => void heard.push(`end ${written(sizes)}`),
      onCollapseChange: (name, collapsed) =>
        void heard.push(`${name} ${collapsed ? "shut" : "open"}`),
      ...options,
    }),
  );
  rendered.update({ resize });
  await framesDrawn(4);
  const section = (name: Name) => {
    const found = rendered.root.querySelector<HTMLElement>(`:scope > ${tags[name]}`);
    if (found === null) throw new Error(`the shell has no ${name}`);
    return found;
  };
  const sizeOf = (name: Name) => {
    const { width, height } = section(name).getBoundingClientRect();
    return Math.round(name === "navbar" || name === "aside" ? width : height);
  };
  const handleOf = (name: Name) => {
    const found = section(name).querySelector<HTMLElement>("[role=separator]");
    if (found === null) throw new Error(`the ${name} has no handle`);
    return found;
  };
  const press = async (name: Name, key: string, given: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...given });
    handleOf(name).dispatchEvent(event);
    await framesDrawn(4);
    return event.defaultPrevented;
  };
  const drag = async (
    name: Name,
    moves: readonly (readonly [x: number, y: number])[],
    end: "pointerup" | "pointercancel" | "Escape" | "none" = "pointerup",
  ) => {
    const { left, top } = handleOf(name).getBoundingClientRect();
    handleOf(name).dispatchEvent(pointer("pointerdown", left, top));
    for (const [x, y] of moves) {
      document.dispatchEvent(pointer("pointermove", left + x, top + y));
      await framesDrawn(4);
    }
    if (end === "Escape") {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", cancelable: true }));
    }
    if (end !== "none") {
      document.dispatchEvent(pointer(end === "Escape" ? "pointerup" : end, left, top));
    }
    await framesDrawn(4);
  };
  return { resize, section, sizeOf, handleOf, press, drag, heard: () => heard.splice(0) };
}

const entries: readonly FunctionEntry<typeof reference>[] = [
  {
    ...holds,
    id: "createAppShellResize.handles.named",
    says: "each section named in the options, and no other, has a handle: a separator with a name, the section it controls, its size and its limits",
    fixture: shell,
    assert: async (rendered) => {
      const { handleOf, section, resize } = await resizing(rendered, {
        navbar: { min: 100, max: 400 },
        footer: { label: "Height of the player" },
      });
      expect(rendered.root.querySelectorAll("[role=separator]").length, "handles").toBe(2);
      expect(
        names.map((name) => resize[name].enabled()),
        "enabled",
      ).toEqual([true, false, false, true]);
      const read = (name: Name, attribute: string) => handleOf(name).getAttribute(attribute);
      expect(read("navbar", "aria-label"), "its name").toBe("Resize navbar");
      expect(read("footer", "aria-label"), "label").toBe("Height of the player");
      expect(read("navbar", "aria-controls"), "aria-controls").toBe(section("navbar").id);
      expect(section("navbar").id, "an id of its own").not.toBe("");
      expect(read("navbar", "aria-orientation"), "beside").toBe("vertical");
      expect(read("footer", "aria-orientation"), "below").toBe("horizontal");
      expect(read("navbar", "aria-valuenow"), "its size").toBe("200");
      expect(read("navbar", "aria-valuemin"), "min").toBe("100");
      expect(read("navbar", "aria-valuemax"), "max").toBe("400");
      expect(read("footer", "aria-valuemax"), "the viewport").toBe(String(window.innerHeight));
      expect(await rendered.axe(), "axe").toEqual([]);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.handles.styled",
    says: "classes, styles and attributes of the shell reach a handle as resizeHandle, and unstyled takes the look off it",
    fixture: {
      ...shell,
      unbuilt: {
        ...shell.unbuilt,
        classes: { resizeHandle: "a-handle" },
        styles: { resizeHandle: { opacity: "0.3" } },
        attributes: { resizeHandle: { "data-test-id": "handle" } },
      },
    } as Fixture,
    assert: async (rendered) => {
      const { handleOf } = await resizing(rendered, { navbar: {} });
      const handle = handleOf("navbar");
      expect(handle.classList.contains("a-handle"), "classes").toBe(true);
      expect(getComputedStyle(handle).opacity, "styles").toBe("0.3");
      expect(handle.dataset.testId, "attributes").toBe("handle");
      rendered.update({ unstyled: true });
      expect(getComputedStyle(handle).position, "unstyled").toBe("static");
    },
  },
  {
    ...holds,
    id: "createAppShellResize.drag.each-side",
    says: "a drag away from a section's edge makes it larger, and the content follows",
    fixture: shell,
    assert: async (rendered) => {
      const { drag, sizeOf, section } = await resizing(rendered, {
        navbar: {},
        aside: {},
        header: {},
        footer: {},
      });
      await drag("navbar", [[30, 0]]);
      await drag("aside", [[-20, 0]]);
      await drag("header", [[0, 15]]);
      await drag("footer", [[0, -10]]);
      expect(names.map(sizeOf)).toEqual([230, 170, 75, 50]);
      const main = section("navbar").parentElement?.querySelector("main") as HTMLElement;
      const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(main);
      expect([paddingTop, paddingRight, paddingBottom, paddingLeft], "the content").toEqual([
        "75px",
        "170px",
        "50px",
        "230px",
      ]);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.drag.told",
    says: "onResize hears each move, onResizeEnd the end, and size changes only then",
    fixture: shell,
    assert: async (rendered) => {
      const { drag, heard, resize, sizeOf, handleOf } = await resizing(rendered, {
        navbar: { max: 240 },
        initialSizes: { footer: 55 },
      });
      await drag("navbar", [[10, 0]], "none");
      expect(sizeOf("navbar"), "during the drag").toBe(210);
      expect(resize.navbar.size(), "size").toBeUndefined();
      expect(resize.navbar.active(), "active").toBe(true);
      expect(handleOf("navbar").dataset.active, "data-active").toBe("");
      expect(rendered.root.dataset.resizing, "data-resizing").toBe("");
      const { left, top } = handleOf("navbar").getBoundingClientRect();
      document.dispatchEvent(pointer("pointermove", left + 100, top));
      document.dispatchEvent(pointer("pointerup", left + 100, top));
      await framesDrawn(4);
      expect(heard()).toEqual([
        "resize navbar 210 footer 55",
        "resize navbar 240 footer 55",
        "end navbar 240 footer 55",
      ]);
      expect(resize.sizes()).toEqual({ navbar: 240, footer: 55 });
      expect(resize.navbar.active(), "active").toBe(false);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.drag.no-move",
    says: "a press without a move changes nothing and calls nothing",
    fixture: shell,
    assert: async (rendered) => {
      const { drag, heard, resize } = await resizing(rendered, { navbar: {} });
      await drag("navbar", []);
      expect(resize.sizes()).toEqual({});
      expect(heard()).toEqual([]);
    },
  },
  ...(["Escape", "pointercancel"] as const).map((end) => ({
    ...holds,
    id: `createAppShellResize.drag.${end === "Escape" ? "escape" : "cancel"}` as const,
    says: `${end} ends a drag at the size it started from, tells no end, and takes back a collapse it told`,
    fixture: shell,
    assert: async (rendered: Rendered) => {
      const { drag, heard, resize, sizeOf } = await resizing(rendered, {
        navbar: { min: 100, collapseThreshold: 120 },
      });
      await drag("navbar", [[-90, 0]], end);
      expect(sizeOf("navbar")).toBe(200);
      expect(resize.sizes()).toEqual({});
      expect(heard()).toEqual(["resize navbar 110", "navbar shut", "navbar open"]);
    },
  })),
  {
    ...holds,
    id: "createAppShellResize.drag.second-pointer",
    says: "a second pointer does not disturb a drag",
    fixture: shell,
    assert: async (rendered) => {
      const { drag, handleOf, sizeOf } = await resizing(rendered, { navbar: {}, aside: {} });
      await drag("navbar", [[10, 0]], "none");
      handleOf("aside").dispatchEvent(pointer("pointerdown", 0, 0, 2));
      document.dispatchEvent(pointer("pointermove", -50, 0, 2));
      document.dispatchEvent(pointer("pointerup", -50, 0, 2));
      await framesDrawn(4);
      expect([sizeOf("navbar"), sizeOf("aside")]).toEqual([210, 150]);
      document.dispatchEvent(pointer("pointerup", 0, 0));
      await framesDrawn(4);
      expect(sizeOf("navbar")).toBe(210);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.keys.steps",
    says: "an arrow along the axis moves the edge by 10, by 50 with Shift, Home and End go to the limits, and the end is told",
    fixture: shell,
    assert: async (rendered) => {
      const { press, sizeOf, heard } = await resizing(rendered, {
        navbar: { min: 100, max: 400 },
        header: {},
      });
      expect(await press("navbar", "ArrowRight"), "taken").toBe(true);
      expect(sizeOf("navbar"), "an arrow").toBe(210);
      await press("navbar", "ArrowLeft", { shiftKey: true });
      expect(sizeOf("navbar"), "with Shift").toBe(160);
      expect(await press("navbar", "ArrowDown"), "the other axis").toBe(false);
      expect(await press("navbar", "ArrowLeft", { altKey: true }), "Alt").toBe(false);
      expect(sizeOf("navbar"), "left alone").toBe(160);
      await press("navbar", "Home");
      expect(sizeOf("navbar"), "Home").toBe(100);
      await press("navbar", "End");
      expect(sizeOf("navbar"), "End").toBe(400);
      await press("header", "ArrowDown");
      expect(sizeOf("header"), "down").toBe(70);
      expect(heard()).toEqual([
        "end navbar 210",
        "end navbar 160",
        "end navbar 100",
        "end navbar 400",
        "end navbar 400 header 70",
      ]);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.keys.right-to-left",
    says: "in a page that runs right to left the arrows and the drag follow the screen",
    fixture: { ...shell, pageDir: "rtl" },
    assert: async (rendered) => {
      const { press, drag, sizeOf } = await resizing(rendered, { navbar: {} });
      await press("navbar", "ArrowLeft");
      expect(sizeOf("navbar"), "ArrowLeft").toBe(210);
      await drag("navbar", [[-20, 0]]);
      expect(sizeOf("navbar"), "to the left").toBe(230);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.collapse.threshold",
    says: "onCollapseChange tells once when the asked size goes under collapseThreshold and once when it comes back, also past min",
    fixture: shell,
    assert: async (rendered) => {
      const { drag, press, sizeOf, heard } = await resizing(rendered, {
        navbar: { min: 150, collapseThreshold: 100 },
        onResize: () => undefined,
      });
      await drag("navbar", [
        [-90, 0],
        [-120, 0],
        [-130, 0],
        [-60, 0],
      ]);
      expect(sizeOf("navbar"), "held at min").toBe(150);
      expect(heard()).toEqual(["navbar shut", "navbar open", "end navbar 150"]);
      await press("navbar", "ArrowLeft", { shiftKey: true });
      expect(heard(), "a key that asks for 100").toEqual(["end navbar 150"]);
      await press("navbar", "ArrowLeft", { shiftKey: true });
      await press("navbar", "Home");
      expect(heard(), "min is over the threshold").toEqual(["end navbar 150", "end navbar 150"]);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.sizes.initial",
    says: "initialSizes holds until a section is changed, and a reset goes to the configured size and not back to it",
    fixture: shell,
    assert: async (rendered) => {
      const { resize, sizeOf, handleOf, heard } = await resizing(rendered, {
        navbar: {},
        initialSizes: { navbar: 260, aside: 170 },
      });
      expect([sizeOf("navbar"), sizeOf("aside")], "initial").toEqual([260, 170]);
      handleOf("navbar").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      await framesDrawn(4);
      expect([sizeOf("navbar"), sizeOf("aside")], "a double click").toEqual([200, 170]);
      expect(handleOf("navbar").getAttribute("aria-valuenow"), "aria-valuenow").toBe("200");
      resize.navbar.setSize(222);
      await framesDrawn(4);
      expect(resize.navbar.size(), "setSize").toBe(222);
      expect(sizeOf("navbar"), "setSize").toBe(222);
      resize.navbar.reset();
      await framesDrawn(4);
      expect(resize.navbar.size(), "reset").toBeUndefined();
      resize.resetAll();
      await framesDrawn(4);
      expect(resize.sizes(), "resetAll").toEqual({});
      expect(sizeOf("aside"), "resetAll").toBe(150);
      expect(heard(), "commands call nothing").toEqual([]);
    },
  },
  {
    ...holds,
    id: "createAppShellResize.handles.seen",
    says: "a handle shows a bar before anything hovers over it, across for a bar of the page and upright for a side, in the middle of what is seen of its section",
    fixture: shell,
    assert: async (rendered) => {
      const { handleOf } = await resizing(rendered, { navbar: {}, header: {} });
      const bar = (name: "navbar" | "header") => {
        const { width, height, backgroundColor } = getComputedStyle(handleOf(name), "::after");
        return { size: [width, height], backgroundColor };
      };
      expect(bar("navbar").size, "a side").toEqual(["4px", "24px"]);
      expect(bar("header").size, "a bar of the page").toEqual(["24px", "4px"]);
      const muted = document.createElement("i");
      muted.style.color = "var(--osechi-color-muted)";
      rendered.root.append(muted);
      expect(bar("navbar").backgroundColor, "its colour").toBe(getComputedStyle(muted).color);
      muted.remove();
      const place = () => getComputedStyle(handleOf("navbar"), "::after").position;
      expect(place(), "in the middle of a side as high as the page").toBe("absolute");
      rendered.update({ mode: "static" });
      expect(place(), "in the middle of what is seen of a side that scrolls").toBe("sticky");
    },
  },
  {
    ...holds,
    id: "createAppShellResize.handles.hidden",
    says: "a handle is there only while its section stands beside the content",
    fixture: shell,
    assert: async (rendered) => {
      const { handleOf } = await resizing(rendered, { navbar: {} });
      rendered.update({ navbar: { width: 200, breakpoint: "sm" } });
      const isDrawn = () => handleOf("navbar").getClientRects().length > 0;
      await rendered.atWidth(1000, () => expect(isDrawn(), "wide").toBe(true));
      await rendered.atWidth(500, () => expect(isDrawn(), "narrow").toBe(false));
      rendered.update({ navbar: { width: 200, breakpoint: "sm", collapsed: { desktop: true } } });
      await rendered.atWidth(1000, () => expect(isDrawn(), "collapsed").toBe(false));
    },
  },
];

export const createAppShellResizeSpec: FunctionSpec<typeof reference> = { reference, entries };
