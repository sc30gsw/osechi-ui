import { expect } from "vite-plus/test";
import { atRest, computed, testColours, unbuilt, systemColor } from "#/spec/fixtures.ts";
import type { Rendered } from "#/spec/format.ts";
import {
  boxOf,
  near,
  shownTooltip,
  shows,
  soon,
  targetOf,
  type TooltipEntry,
} from "#/spec/tooltip-reference.ts";

const holds = (entry: Omit<TooltipEntry, "status">): TooltipEntry => ({
  ...entry,
  status: "holds",
});

const { olive } = testColours;

const heard: unknown[] = [];

const arrowOf = ({ at }: Pick<Rendered, "at">) => at({ part: "arrow" });

const nearTheTop = { left: 150, top: 2 };

const centre = ({ left, width }: DOMRect) => left + width / 2;

const gapAbove = (rendered: Rendered) =>
  boxOf(targetOf(rendered)).top - boxOf(rendered.root).bottom;

export const tooltipPlacement: readonly TooltipEntry[] = [
  holds({
    id: "Tooltip.place.position",
    says: "position is the side and the end the tooltip is at, top unless given, and data-position names it",
    about: "prop position",
    fixture: shownTooltip({ middlewares: { flip: false, shift: false } }),
    assert: async (rendered) => {
      await shows(rendered);
      const { root, update } = rendered;
      const target = boxOf(targetOf(rendered));
      expect(root.dataset.position).toBe("top");
      expect(boxOf(root).bottom).toBeLessThan(target.top);
      update({ position: "bottom-start" });
      expect(root.dataset.position).toBe("bottom-start");
      await soon(() => expect(boxOf(root).left).toEqual(near(target.left)));
      await soon(() => expect(boxOf(root).top).toBeGreaterThan(target.bottom));
      update({ position: "right" });
      await soon(() => expect(boxOf(root).left).toBeGreaterThan(target.right));
    },
  }),
  holds({
    id: "Tooltip.place.offset",
    says: "offset is the pixels between the target and the tooltip, 5 unless given, and an arrow adds half of its size",
    about: "prop offset",
    fixture: shownTooltip(),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => expect(gapAbove(rendered)).toEqual(near(5)));
      rendered.update({ offset: 20 });
      await soon(() => expect(gapAbove(rendered)).toEqual(near(20)));
      rendered.update({ arrowSize: 12, withArrow: true });
      await soon(() => expect(gapAbove(rendered)).toEqual(near(26)));
    },
  }),
  holds({
    id: "Tooltip.place.on-position-change",
    says: "onPositionChange is called with the position the tooltip flips to",
    about: "prop onPositionChange",
    fixture: shownTooltip(
      { onPositionChange: (position: unknown) => void heard.push(position) },
      nearTheTop,
    ),
    assert: async (rendered) => {
      await soon(() => expect(rendered.root.dataset.position).toBe("bottom"));
      expect(heard.splice(0)).toEqual(["bottom"]);
    },
  }),
  holds({
    id: "Tooltip.place.middlewares",
    says: "the tooltip flips where it has no room, and middlewares with flip off keeps its side",
    about: "prop middlewares",
    fixture: shownTooltip({}, nearTheTop),
    assert: async (rendered) => {
      await soon(() => expect(rendered.root.dataset.position).toBe("bottom"));
      rendered.update({ middlewares: { flip: false } });
      await soon(() => expect(rendered.root.dataset.position).toBe("top"));
    },
  }),
  holds({
    id: "Tooltip.place.inline",
    says: "on a target that wraps over lines, inline centres it over the first line and not over the box around all of them",
    about: "prop inline",
    fixture: unbuilt(
      "Box",
      {
        style: {
          position: "fixed",
          left: "150px",
          top: "300px",
          width: "100px",
          font: "16px monospace",
        },
      },
      [
        unbuilt(
          "Tooltip",
          {
            label: "Tip",
            opened: true,
            inline: true,
            withinPortal: false,
            transitionProps: { duration: 0 },
          },
          [unbuilt("Box", { component: "a", href: "#first", "data-target": "" }, "aa aaaaaaaaa")],
        ),
      ],
    ),
    assert: async (rendered) => {
      const tip = rendered.root.querySelector<HTMLElement>('[role="tooltip"]');
      if (tip === null) throw new Error("the tooltip is not in the page.");
      await shows({ root: tip });
      const [first] = targetOf(rendered).getClientRects();
      if (first === undefined) throw new Error("the target has no line.");
      await soon(() => expect(centre(boxOf(tip)), "its middle").toEqual(near(centre(first))));
    },
  }),
  holds({
    id: "Tooltip.place.detached",
    says: "the tooltip is hidden while its target is out of view, and hideDetached={false} shows it",
    about: "prop hideDetached",
    fixture: shownTooltip({ middlewares: { flip: false, shift: false } }),
    assert: async (rendered) => {
      await shows(rendered);
      targetOf(rendered).style.top = "-200px";
      window.dispatchEvent(new Event("resize"));
      await soon(() =>
        expect(rendered.root.checkVisibility({ visibilityProperty: true })).toBe(false),
      );
      rendered.update({ hideDetached: false });
      await soon(() =>
        expect(rendered.root.checkVisibility({ visibilityProperty: true })).toBe(true),
      );
    },
  }),
  holds({
    id: "Tooltip.arrow.shown",
    says: "withArrow draws an arrow on the side of the target, of the tooltip's background, and there is none without it",
    about: "prop withArrow",
    fixture: shownTooltip(),
    assert: async (rendered) => {
      expect(rendered.all({ part: "arrow" })).toHaveLength(0);
      rendered.update({ withArrow: true });
      await shows(rendered);
      expect(computed(arrowOf(rendered), "background-color")).toBe(
        computed(rendered.root, "background-color"),
      );
      expect(boxOf(arrowOf(rendered)).bottom).toBeGreaterThan(boxOf(rendered.root).bottom);
    },
  }),
  holds({
    id: "Tooltip.arrow.size",
    says: "arrowSize is the arrow's width and height, 4 unless given",
    about: "prop arrowSize",
    fixture: shownTooltip({ withArrow: true }),
    assert: (rendered) => {
      const size = () => {
        const { width, height } = arrowOf(rendered).style;
        return [width, height];
      };
      expect(size()).toEqual(["4px", "4px"]);
      rendered.update({ arrowSize: 12 });
      expect(size()).toEqual(["12px", "12px"]);
    },
  }),
  holds({
    id: "Tooltip.arrow.offset",
    says: "arrowOffset is the pixels between the arrow and the corner it is near, 5 unless given",
    about: "prop arrowOffset",
    fixture: shownTooltip({ position: "top-start", withArrow: true }),
    assert: async (rendered) => {
      await atRest();
      expect(arrowOf(rendered).style.left).toBe("5px");
      rendered.update({ arrowOffset: 16 });
      expect(arrowOf(rendered).style.left).toBe("16px");
    },
  }),
  holds({
    id: "Tooltip.arrow.radius",
    says: "arrowRadius rounds the arrow's tip",
    about: "prop arrowRadius",
    fixture: shownTooltip({ arrowRadius: 2, withArrow: true }),
    assert: (rendered) => {
      expect(computed(arrowOf(rendered), "border-bottom-right-radius")).toBe("2px");
    },
  }),
  holds({
    id: "Tooltip.arrow.position",
    says: "arrowPosition center puts the arrow at the middle of the target, and merge squares the corner it is on",
    about: "prop arrowPosition",
    fixture: shownTooltip({ arrowPosition: "center", position: "top-start", withArrow: true }),
    assert: async (rendered) => {
      await atRest();
      expect(arrowOf(rendered).style.left).toContain("--arrow-offset");
      rendered.update({ arrowPosition: "merge" });
      expect(computed(rendered.root, "border-bottom-left-radius")).toBe("0px");
    },
  }),
  holds({
    id: "Tooltip.look.label",
    says: "label is what the tooltip says",
    about: "prop label",
    fixture: shownTooltip(),
    assert: ({ root, update }) => {
      expect(root.textContent).toBe("Saves the page");
      update({ label: "Saves a copy" });
      expect(root.textContent).toBe("Saves a copy");
    },
  }),
  holds({
    id: "Tooltip.look.multiline",
    says: "the text is on one line, and multiline wraps it in at most 20rem, or in w when it is given",
    about: "prop multiline",
    fixture: shownTooltip({ label: "Saves the page and all that is in it. ".repeat(4) }),
    assert: async (rendered) => {
      await shows(rendered);
      await atRest();
      const { root, update } = rendered;
      expect(computed(root, "white-space")).toBe("nowrap");
      expect(boxOf(root).width).toBeGreaterThan(320);
      update({ multiline: true });
      expect(boxOf(root).width).toEqual(near(320));
      update({ w: 200 });
      expect(boxOf(root).width).toEqual(near(200));
    },
  }),
  holds({
    id: "Tooltip.look.color",
    says: "color is the tooltip's background, and its text is black or white by how light the colour is",
    about: "prop color",
    fixture: shownTooltip({ autoContrast: true, color: "rgb(0, 0, 90)" }),
    assert: ({ root, update }) => {
      expect(computed(root, "background-color")).toBe("rgb(0, 0, 90)");
      const onDark = computed(root, "color");
      update({ color: "rgb(250, 250, 200)" });
      expect(computed(root, "background-color")).toBe("rgb(250, 250, 200)");
      expect(computed(root, "color")).not.toBe(onDark);
    },
  }),
  holds({
    id: "Tooltip.look.auto-contrast",
    says: "autoContrast={false} keeps the text white on a light colour",
    about: "prop autoContrast",
    fixture: shownTooltip({ autoContrast: false, color: olive }),
    assert: ({ root, update }) => {
      const white = computed(root, "color");
      update({ color: "rgb(250, 250, 200)" });
      expect(computed(root, "color")).toBe(white);
    },
  }),
  holds({
    id: "Tooltip.look.forced-colors",
    says: "with forced colours, which drop the shadow and give the page's own background, a line of the system's text colour goes round the tooltip, and its arrow takes that colour",
    about: "part root",
    fixture: shownTooltip({ withArrow: true }),
    media: { forcedColors: true },
    assert: (rendered) => {
      const text = systemColor("CanvasText");
      const edge = rendered.root;
      expect([computed(edge, "outline-style"), computed(edge, "outline-width")]).toEqual([
        "solid",
        "1px",
      ]);
      expect(computed(edge, "outline-color")).toBe(text);
      expect(computed(arrowOf(rendered), "background-color"), "the arrow").toBe(text);
    },
  }),
  holds({
    id: "Tooltip.look.radius",
    says: "radius given a key, a number or a length rounds the tooltip through --tooltip-radius",
    about: "prop radius",
    fixture: shownTooltip(),
    assert: ({ root, update }) => {
      for (const [radius, wanted] of [
        ["sm", "4px"],
        [10, "10px"],
        ["1px", "1px"],
      ]) {
        update({ radius });
        expect(computed(root, "border-top-left-radius"), String(radius)).toBe(wanted);
      }
    },
  }),
  holds({
    id: "Tooltip.vars.over-radius",
    says: "vars given a function puts its value of --tooltip-radius on the tooltip over the one of radius",
    about: "variable --tooltip-radius",
    fixture: shownTooltip({ radius: 3, vars: () => ({ root: { "--tooltip-radius": "9px" } }) }),
    assert: ({ root }) => {
      expect(computed(root, "border-top-left-radius")).toBe("9px");
    },
  }),
  holds({
    id: "Tooltip.look.z-index",
    says: "zIndex is the tooltip's z-index, 300 unless given",
    about: "prop zIndex",
    fixture: shownTooltip(),
    assert: ({ root, update }) => {
      expect(computed(root, "z-index")).toBe("300");
      update({ zIndex: 20 });
      expect(computed(root, "z-index")).toBe("20");
    },
  }),
];
