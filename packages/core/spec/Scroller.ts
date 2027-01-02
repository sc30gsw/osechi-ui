import { expect } from "vite-plus/test";
import { atRest, computed, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "children",
    "scrollAmount",
    "controlSize",
    "edgeGradientColor",
    "startControlProps",
    "endControlProps",
    "startControlIcon",
    "endControlIcon",
    "showStartControl",
    "showEndControl",
    "draggable",
    "withControls",
  ],
  parts: ["root", "container", "content", "control", "chevron"],
  variables: ["--scroller-control-size", "--scroller-background-color"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

type Found = Pick<Rendered, "all" | "at">;

const container = { part: "container" } as const;

const itemWidth = 100;

const buttons = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const button = document.createElement("button");
    button.textContent = `Item ${index + 1}`;
    button.style.cssText = `box-sizing:border-box;flex:none;height:32px;margin:0;width:${itemWidth}px`;
    return button;
  });

const scroller = (props: Props = {}): Fixture =>
  unbuilt("Scroller", { w: 300, children: () => buttons(10), ...props });

const controlsOf = ({ all }: Found) => {
  const [start, end] = all({ part: "control" });
  if (start === undefined || end === undefined) throw new Error("the scroller has no controls");
  return { start, end };
};

const isShown = (control: HTMLElement) => !control.hasAttribute("data-hidden");

const shownSides = (found: Found) => {
  const { start, end } = controlsOf(found);
  return [isShown(start) && "start", isShown(end) && "end"].filter(Boolean);
};

const showing = (found: Found, sides: readonly string[], says?: string) =>
  expect.poll(() => shownSides(found), { message: says }).toEqual(sides);

const place = ({ at }: Found) => Math.round(Math.abs(at(container).scrollLeft));

const goTo = ({ at }: Found, left: number) => at(container).scrollTo({ left, behavior: "instant" });

const mouse = (target: EventTarget, type: string, clientX: number) =>
  target.dispatchEvent(
    new MouseEvent(type, {
      bubbles: true,
      buttons: type === "mouseup" ? 0 : 1,
      cancelable: true,
      clientX,
    }),
  );

const turnsOf = ({ all }: Found) =>
  all({ part: "chevron" }).map((chevron) =>
    Math.round(new DOMMatrix(computed(chevron, "transform")).b),
  );

const heard: string[] = [];

const widths = { xs: "30px", sm: "40px", md: "50px", lg: "60px", xl: "70px" } as const;

const entries: readonly Entry[] = [
  {
    id: "Scroller.controls.where-content-waits",
    says: "a control shows on the side where content waits, and both show in the middle",
    about: "prop children",
    fixture: scroller(),
    assert: async (found) => {
      await showing(found, ["end"]);
      goTo(found, 100);
      await showing(found, ["start", "end"], "in the middle");
      goTo(found, 700);
      await showing(found, ["start"], "at the end");
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.none-where-all-fits",
    says: "content that fits shows no control, and one shows once the content grows",
    about: "prop children",
    fixture: scroller({ children: () => buttons(2) }),
    assert: async (found) => {
      await showing(found, []);
      found.at({ part: "content" }).append(...buttons(3));
      await showing(found, ["end"], "after it grew");
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.hidden",
    says: "a control that is not shown is out of the tab order, hidden from assistive technology and takes no press",
    about: "part control",
    fixture: scroller(),
    assert: async (found) => {
      await showing(found, ["end"]);
      const { start, end } = controlsOf(found);
      expect(start.getAttribute("aria-hidden"), "hidden").toBe("true");
      expect(start.tabIndex, "its tab stop").toBe(-1);
      expect(computed(start, "pointer-events"), "its presses").toBe("none");
      expect(end.hasAttribute("aria-hidden"), "shown").toBe(false);
      expect(end.tabIndex, "its tab stop").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.names",
    says: "each control is named after the side it scrolls to and says which end it stands at",
    about: "part control",
    fixture: scroller(),
    assert: (found) => {
      const { start, end } = controlsOf(found);
      expect(start.getAttribute("aria-label")).toBe("Scroll left");
      expect(start.getAttribute("data-position")).toBe("start");
      expect(start.getAttribute("type")).toBe("button");
      expect(end.getAttribute("aria-label")).toBe("Scroll right");
      expect(end.getAttribute("data-position")).toBe("end");
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.turned",
    says: "a scroller that turns right to left later names its controls after their new sides",
    about: "part control",
    fixture: scroller(),
    assert: async (found) => {
      const { start, end } = controlsOf(found);
      const names = () => [start.getAttribute("aria-label"), end.getAttribute("aria-label")];
      expect(names()).toEqual(["Scroll left", "Scroll right"]);
      found.update({ dir: "rtl" });
      await expect.poll(names).toEqual(["Scroll right", "Scroll left"]);
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.turned-with-the-page",
    says: "a scroller under a DirectionProvider names its controls after their new sides when the page turns",
    about: "part control",
    fixture: { ...unbuilt("DirectionProvider", {}, [scroller()]), pageDir: "ltr" },
    assert: async ({ all, container: page }) => {
      const names = () =>
        all({ of: "Scroller", part: "control" }).map((control) =>
          control.getAttribute("aria-label"),
        );
      expect(names()).toEqual(["Scroll left", "Scroll right"]);
      page.ownerDocument.documentElement.dir = "rtl";
      await expect.poll(names).toEqual(["Scroll right", "Scroll left"]);
    },
    status: "holds",
  },
  {
    id: "Scroller.container.room-for-a-ring",
    says: "the scroller is as high as its items, and leaves 4 pixels over and under them where a focus ring is not cut",
    about: "part container",
    fixture: scroller(),
    assert: ({ at, root }) => {
      const scrolled = at(container).getBoundingClientRect();
      const own = root.getBoundingClientRect();
      expect(own.height, "its height").toBe(32);
      expect([own.top - scrolled.top, scrolled.bottom - own.bottom], "the room").toEqual([4, 4]);
      expect(computed(root, "overflow-y")).toBe("visible");
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.forced-colours",
    says: "in forced colours a control has a ground, so its chevron is not drawn over an item",
    about: "part control",
    media: { forcedColors: true },
    fixture: scroller(),
    assert: (found) => {
      expect(computed(controlsOf(found).end, "background-color")).not.toBe("rgba(0, 0, 0, 0)");
    },
    status: "holds",
  },
  {
    id: "Scroller.unstyled.chevron",
    says: "an unstyled scroller keeps its chevrons 16 pixels wide",
    about: "part chevron",
    fixture: scroller({ unstyled: true }),
    assert: ({ all }) => {
      const widths = all({ part: "control" }).map(
        (control) => control.querySelector("svg")?.getBoundingClientRect().width,
      );
      expect(widths).toEqual([16, 16]);
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.props-without-a-value",
    says: "a prop of a control that is given no value leaves its type, its name, its place in the tab order and what hides it",
    about: "prop startControlProps",
    fixture: scroller({
      startControlProps: {
        "aria-hidden": undefined,
        "aria-label": undefined,
        tabindex: undefined,
        type: undefined,
      },
    }),
    assert: async (found) => {
      await showing(found, ["end"]);
      const { start } = controlsOf(found);
      expect(start.getAttribute("type")).toBe("button");
      expect(start.getAttribute("aria-label")).toBe("Scroll left");
      expect(start.tabIndex, "its tab stop while hidden").toBe(-1);
      expect(start.getAttribute("aria-hidden")).toBe("true");
    },
    status: "holds",
  },
  {
    id: "Scroller.controls.right-to-left",
    says: "in a right-to-left scroller the start is on the right, its control is named after that side and the end scrolls left",
    about: "part control",
    fixture: scroller({ dir: "rtl" }),
    assert: async (found) => {
      await showing(found, ["end"]);
      const { start, end } = controlsOf(found);
      await expect.poll(() => start.getAttribute("aria-label")).toBe("Scroll right");
      expect(end.getAttribute("aria-label")).toBe("Scroll left");
      expect(turnsOf(found), "the chevrons").toEqual([-1, 1]);
      expect(computed(start, "background-image"), "the fade").toContain("to left");
      expect(computed(end, "background-image"), "the end's fade").not.toContain("to left");
      expect(start.getBoundingClientRect().right, "the start").toBe(
        found.root.getBoundingClientRect().right,
      );
      end.click();
      await expect.poll(() => place(found)).toBe(200);
      expect(found.at(container).scrollLeft, "to the left").toBeLessThan(0);
    },
    status: "holds",
  },
  {
    id: "Scroller.scroll-amount.press",
    says: "a press of a control scrolls 200 pixels, or scrollAmount, towards its side",
    about: "prop scrollAmount",
    fixture: scroller(),
    assert: async (found) => {
      await showing(found, ["end"]);
      const { start, end } = controlsOf(found);
      end.click();
      await expect.poll(() => place(found), { message: "to the end" }).toBe(200);
      found.update({ scrollAmount: 150 });
      start.click();
      await expect.poll(() => place(found), { message: "back" }).toBe(50);
    },
    status: "holds",
  },
  {
    id: "Scroller.show-start-control.always",
    says: "showStartControl and showEndControl keep a control in view where nothing waits",
    about: "prop showStartControl",
    fixture: scroller({ children: () => buttons(1), showStartControl: true }),
    assert: async (found) => {
      await showing(found, ["start"]);
      found.update({ showEndControl: true });
      await showing(found, ["start", "end"], "with showEndControl");
    },
    status: "holds",
  },
  {
    id: "Scroller.show-end-control.focus",
    says: "a control that goes while it has the focus gives it to the other, or lets it go where that is hidden too",
    about: "prop showEndControl",
    fixture: scroller({
      children: () => buttons(1),
      showEndControl: true,
      showStartControl: true,
    }),
    assert: async (found) => {
      const { start, end } = controlsOf(found);
      end.focus();
      expect(document.activeElement, "at first").toBe(end);
      found.update({ showEndControl: false });
      await expect.poll(() => document.activeElement, { message: "the other" }).toBe(start);
      found.update({ showStartControl: false });
      await expect.poll(() => document.activeElement, { message: "none" }).toBe(document.body);
    },
    status: "holds",
  },
  {
    id: "Scroller.with-controls.none",
    says: "withControls={false} draws no control, and the content still scrolls",
    about: "prop withControls",
    fixture: scroller({ withControls: false, showStartControl: true }),
    assert: (found) => {
      expect(found.all({ part: "control" })).toHaveLength(0);
      goTo(found, 100);
      expect(place(found)).toBe(100);
    },
    status: "holds",
  },
  {
    id: "Scroller.draggable.drag",
    says: "a mouse drags the content, and the container says so while it does",
    about: "prop draggable",
    fixture: scroller(),
    assert: async (found) => {
      await showing(found, ["end"]);
      const content = found.at(container);
      expect(content.hasAttribute("data-draggable")).toBe(true);
      expect(computed(content, "cursor"), "at rest").toBe("grab");
      expect(computed(content, "-webkit-user-select"), "its text").toBe("none");
      mouse(content, "mousedown", 200);
      mouse(document, "mousemove", 80);
      await expect.poll(() => content.hasAttribute("data-dragging")).toBe(true);
      expect(computed(content, "cursor"), "in a drag").toBe("grabbing");
      expect(place(found), "the content").toBe(120);
      mouse(document, "mouseup", 80);
      await expect.poll(() => content.hasAttribute("data-dragging")).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Scroller.draggable.off",
    says: "draggable={false} leaves the content where it is and lets its text be selected",
    about: "prop draggable",
    fixture: scroller({ draggable: false }),
    assert: async (found) => {
      await showing(found, ["end"]);
      const content = found.at(container);
      mouse(content, "mousedown", 200);
      mouse(document, "mousemove", 80);
      expect(place(found), "the content").toBe(0);
      mouse(document, "mouseup", 80);
      expect(content.hasAttribute("data-draggable")).toBe(false);
      expect(computed(content, "-webkit-user-select"), "its text").not.toBe("none");
    },
    status: "holds",
  },
  {
    id: "Scroller.control-size.steps",
    says: "controlSize sets the width of both controls, as a step or a number of pixels",
    about: "prop controlSize",
    fixture: scroller(),
    assert: (found) => {
      const read = () => {
        const { start, end } = controlsOf(found);
        return [computed(start, "width"), computed(end, "width")];
      };
      expect(read(), "at first").toEqual([widths.md, widths.md]);
      for (const [size, width] of Object.entries(widths)) {
        found.update({ controlSize: size });
        expect(read(), size).toEqual([width, width]);
      }
      found.update({ controlSize: 80 });
      expect(read(), "80").toEqual(["80px", "80px"]);
    },
    status: "holds",
  },
  {
    id: "Scroller.edge-gradient-color.colour",
    says: "the content fades into edgeGradientColor under a control",
    about: "prop edgeGradientColor",
    fixture: scroller({ edgeGradientColor: testColours.salmon }),
    assert: (found) => {
      const { start, end } = controlsOf(found);
      expect(computed(start, "background-image")).toContain(testColours.salmon);
      expect(computed(end, "background-image")).toContain(testColours.salmon);
      expect(computed(end, "background-image"), "from the edge").toContain("to left");
      expect(computed(start, "background-image"), "the other edge").not.toContain("to left");
    },
    status: "holds",
  },
  {
    id: "Scroller.start-control-props.given",
    says: "startControlProps names and styles the control at the start, and its onClick runs before the scroll, which preventDefault stops",
    about: "prop startControlProps",
    fixture: scroller({
      startControlProps: {
        "aria-label": "Earlier",
        class: "earlier",
        "data-kind": "back",
        style: { width: "44px" },
        onClick: (event: Event) => {
          heard.push("pressed");
          event.preventDefault();
        },
      },
    }),
    assert: async (found) => {
      heard.length = 0;
      goTo(found, 300);
      await showing(found, ["start", "end"]);
      const { start } = controlsOf(found);
      expect(start.getAttribute("aria-label")).toBe("Earlier");
      expect(start.classList.contains("earlier"), "its class").toBe(true);
      expect(start.dataset.kind).toBe("back");
      expect(computed(start, "width")).toBe("44px");
      start.click();
      await atRest();
      expect(heard).toEqual(["pressed"]);
      expect(place(found), "the content").toBe(300);
    },
    status: "holds",
  },
  {
    id: "Scroller.end-control-props.click",
    says: "the content scrolls after an onClick of endControlProps",
    about: "prop endControlProps",
    fixture: scroller({
      endControlProps: { "aria-label": "Later", onClick: () => heard.push("pressed") },
    }),
    assert: async (found) => {
      heard.length = 0;
      await showing(found, ["end"]);
      const { end } = controlsOf(found);
      expect(end.getAttribute("aria-label")).toBe("Later");
      end.click();
      expect(heard).toEqual(["pressed"]);
      await expect.poll(() => place(found)).toBe(200);
    },
    status: "holds",
  },
  {
    id: "Scroller.start-control-icon.given",
    says: "startControlIcon and endControlIcon take the place of the chevrons",
    about: "prop startControlIcon",
    fixture: scroller({ startControlIcon: "<", endControlIcon: ">" }),
    assert: (found) => {
      const { start, end } = controlsOf(found);
      expect([start.textContent, end.textContent]).toEqual(["<", ">"]);
      expect(found.all({ part: "chevron" })).toHaveLength(0);
    },
    status: "holds",
  },
  {
    id: "Scroller.end-control-icon.chevron",
    says: "without an icon each control draws a chevron that points to its side",
    about: "prop endControlIcon",
    fixture: scroller(),
    assert: (found) => {
      expect(turnsOf(found), "a chevron points down before it is turned").toEqual([1, -1]);
    },
    status: "holds",
  },
  {
    id: "Scroller.keyboard.out-of-the-fade",
    says: "an item that takes the focus from the keyboard under a control is scrolled out from under it",
    about: "part container",
    fixture: scroller(),
    assert: async (found) => {
      await showing(found, ["end"]);
      const items = [...found.at({ part: "content" }).querySelectorAll("button")];
      const third = items[2];
      const fourth = items[3];
      if (third === undefined || fourth === undefined) throw new Error("too few items");
      const focus = (item: HTMLElement) => item.focus({ focusVisible: true, preventScroll: true });
      focus(third);
      expect(third.matches(":focus-visible"), "focus from the keyboard").toBe(true);
      await expect.poll(() => place(found), { message: "past the end" }).toBe(50);
      goTo(found, 320);
      focus(fourth);
      await expect.poll(() => place(found), { message: "before the start" }).toBe(250);
    },
    status: "holds",
  },
  {
    id: "Scroller.variable.control-size",
    says: "--scroller-control-size is the width of the controls",
    about: "variable --scroller-control-size",
    fixture: scroller({ style: { "--scroller-control-size": "33px" } }),
    assert: (found) => {
      expect(computed(controlsOf(found).end, "width")).toBe("33px");
    },
    status: "holds",
  },
  {
    id: "Scroller.variable.background-color",
    says: "--scroller-background-color is the colour the content fades into",
    about: "variable --scroller-background-color",
    fixture: scroller({ style: { "--scroller-background-color": testColours.olive } }),
    assert: (found) => {
      expect(computed(controlsOf(found).end, "background-image")).toContain(testColours.olive);
    },
    status: "holds",
  },
];

export const scrollerSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Scroller",
      reference,
      fixture: (props) => scroller(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...entries,
  ],
};
