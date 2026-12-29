import { expect } from "vite-plus/test";
import { atRest, computed, unbuilt, systemColor } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { escape } from "#/spec/modal-actions.ts";
import { expectStyleProps, layoutStatuses, sharedSuite, stylePropCases } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";
import {
  boxOf,
  isShown,
  near,
  panelOf,
  pointerLeaves,
  shows,
  targetAt,
  targetOf,
} from "#/spec/tooltip-reference.ts";

const reference = {
  props: [
    "label",
    "children",
    "defaultOpened",
    "position",
    "offset",
    "disabled",
    "multiline",
    "color",
    "autoContrast",
    "radius",
    "zIndex",
    "withinPortal",
    "portalProps",
    "ref",
  ],
  parts: ["root"],
  variables: ["--tooltip-radius"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type FloatingEntry = FunctionEntry<typeof reference>;

const floating = (props: Props = {}) =>
  unbuilt(
    "TooltipFloating",
    { label: "Drop here", defaultOpened: true, withinPortal: false, ...props },
    [targetAt({ left: 150, top: 300 }, "Area")],
  );

const holds = (entry: Omit<FloatingEntry, "status">): FloatingEntry => ({
  ...entry,
  status: "holds",
});

const pointer = { x: 200, y: 320 };

function pointsAt(target: Element, { x, y } = pointer): void {
  const at = { clientX: x, clientY: y };
  target.dispatchEvent(new MouseEvent("mouseenter", at));
  target.dispatchEvent(new MouseEvent("mousemove", { ...at, bubbles: true }));
}

const own: readonly FloatingEntry[] = [
  holds({
    id: "TooltipFloating.style-props.position",
    says: "the style props flex and display each change their properties on the root, which take back their values when the prop is taken away",
    about: "part root",
    fixture: floating(),
    assert: (rendered) =>
      expectStyleProps(
        rendered,
        stylePropCases.filter(([prop]) => prop === "flex" || prop === "display"),
      ),
  }),
  holds({
    id: "TooltipFloating.state.pointer",
    says: "the tooltip shows as the pointer enters the target, hides as it leaves, and Escape hides it",
    about: "prop children",
    fixture: floating({ defaultOpened: undefined }),
    assert: async (rendered) => {
      const target = targetOf(rendered);
      expect(isShown(rendered.root), "at first").toBe(false);
      pointsAt(target);
      await shows(rendered);
      pointerLeaves(target);
      await shows(rendered, false);
      pointsAt(target);
      await shows(rendered);
      escape();
      await shows(rendered, false);
    },
  }),
  holds({
    id: "TooltipFloating.state.default-opened",
    says: "defaultOpened shows the tooltip at first",
    about: "prop defaultOpened",
    fixture: floating(),
    assert: (rendered) => shows(rendered),
  }),
  holds({
    id: "TooltipFloating.state.disabled",
    says: "disabled shows no tooltip",
    about: "prop disabled",
    fixture: floating({ disabled: true }),
    assert: async (rendered) => {
      await atRest();
      expect(isShown(rendered.root)).toBe(false);
      rendered.update({ disabled: false });
      await shows(rendered);
    },
  }),
  holds({
    id: "TooltipFloating.place.position",
    says: "position is the side of the pointer the tooltip is on, right unless given",
    about: "prop position",
    fixture: floating({ offset: 0 }),
    assert: async (rendered) => {
      pointsAt(targetOf(rendered));
      await shows(rendered);
      expect(boxOf(rendered.root).left).toEqual(near(pointer.x));
      rendered.update({ position: "top" });
      expect(boxOf(rendered.root).bottom).toEqual(near(pointer.y));
      rendered.update({ position: "bottom-start" });
      expect(boxOf(rendered.root).top).toEqual(near(pointer.y));
      expect(boxOf(rendered.root).left).toEqual(near(pointer.x));
    },
  }),
  holds({
    id: "TooltipFloating.place.offset",
    says: "offset is the pixels between the pointer and the tooltip, 10 unless given",
    about: "prop offset",
    fixture: floating(),
    assert: async (rendered) => {
      pointsAt(targetOf(rendered));
      await shows(rendered);
      expect(boxOf(rendered.root).left).toEqual(near(pointer.x + 10));
      rendered.update({ offset: 30 });
      expect(boxOf(rendered.root).left).toEqual(near(pointer.x + 30));
    },
  }),
  holds({
    id: "TooltipFloating.look.label",
    says: "label is what the tooltip says, and the tooltip has no role and lets the pointer through",
    about: "prop label",
    fixture: floating(),
    assert: ({ root, update }) => {
      expect(root.textContent).toBe("Drop here");
      update({ label: "Drop two files" });
      expect(root.textContent).toBe("Drop two files");
      expect(root.hasAttribute("role")).toBe(false);
      expect(computed(root, "pointer-events")).toBe("none");
    },
  }),
  holds({
    id: "TooltipFloating.look.multiline",
    says: "the text is on one line, and multiline wraps it in at most 20rem",
    about: "prop multiline",
    fixture: floating({ label: "Drop the files that belong here. ".repeat(4) }),
    assert: async (rendered) => {
      await shows(rendered);
      const { root, update } = rendered;
      expect(computed(root, "white-space")).toBe("nowrap");
      update({ multiline: true });
      expect(boxOf(root).width).toEqual(near(320));
    },
  }),
  holds({
    id: "TooltipFloating.look.color",
    says: "color is the tooltip's background",
    about: "prop color",
    fixture: floating({ color: "rgb(0, 0, 90)" }),
    assert: ({ root }) => {
      expect(computed(root, "background-color")).toBe("rgb(0, 0, 90)");
    },
  }),
  holds({
    id: "TooltipFloating.look.auto-contrast",
    says: "autoContrast={false} keeps the text white on a light colour",
    about: "prop autoContrast",
    fixture: floating({ autoContrast: false, color: "rgb(0, 0, 90)" }),
    assert: ({ root, update }) => {
      const white = computed(root, "color");
      update({ color: "rgb(250, 250, 200)" });
      expect(computed(root, "color")).toBe(white);
    },
  }),
  holds({
    id: "TooltipFloating.look.radius",
    says: "radius rounds the tooltip through --tooltip-radius",
    about: "prop radius",
    fixture: floating({ radius: "sm" }),
    assert: ({ root }) => {
      expect(computed(root, "border-top-left-radius")).toBe("4px");
    },
  }),
  holds({
    id: "TooltipFloating.look.forced-colors",
    says: "with forced colours, which drop the shadow and give the page's own background, a line of the system's text colour goes round the tooltip",
    about: "part root",
    fixture: floating(),
    media: { forcedColors: true },
    assert: (rendered) => {
      const text = systemColor("CanvasText");
      const edge = rendered.root;
      expect([computed(edge, "outline-style"), computed(edge, "outline-width")]).toEqual([
        "solid",
        "1px",
      ]);
      expect(computed(edge, "outline-color")).toBe(text);
    },
  }),
  holds({
    id: "TooltipFloating.look.z-index",
    says: "zIndex is the tooltip's z-index, 300 unless given",
    about: "prop zIndex",
    fixture: floating(),
    assert: ({ root, update }) => {
      expect(computed(root, "z-index")).toBe("300");
      update({ zIndex: 20 });
      expect(computed(root, "z-index")).toBe("20");
    },
  }),
  holds({
    id: "TooltipFloating.vars.over-radius",
    says: "vars given a function puts its value of --tooltip-radius on the tooltip over the one of radius",
    about: "variable --tooltip-radius",
    fixture: floating({ radius: 3, vars: () => ({ root: { "--tooltip-radius": "9px" } }) }),
    assert: ({ root }) => {
      expect(computed(root, "border-top-left-radius")).toBe("9px");
    },
  }),
  holds({
    id: "TooltipFloating.portal.shared",
    says: "the tooltip renders in the shared portal node unless withinPortal is false",
    about: "prop withinPortal",
    fixture: unbuilt("Box", {}, [floating({ withinPortal: undefined })]),
    assert: async (rendered) => {
      expect(panelOf(rendered).closest("[data-osechi-shared-portal-node]")).not.toBeNull();
      rendered.update({ withinPortal: false }, 1);
      await atRest();
      expect(rendered.container.contains(panelOf(rendered))).toBe(true);
    },
  }),
  holds({
    id: "TooltipFloating.portal.props",
    says: "the target of portalProps holds the tooltip",
    about: "prop portalProps",
    fixture: unbuilt("Box", {}, [floating({ withinPortal: false })]),
    assert: async (rendered) => {
      const place = document.createElement("section");
      rendered.container.append(place);
      rendered.update({ portalProps: { target: place }, withinPortal: true }, 1);
      await atRest();
      expect(place.contains(panelOf(rendered))).toBe(true);
    },
  }),
  holds({
    id: "TooltipFloating.target.ref",
    says: "ref receives the target",
    about: "prop ref",
    fixture: floating({ ref: (element: Element) => element.setAttribute("data-referred", "") }),
    assert: (rendered) => {
      expect(targetOf(rendered).hasAttribute("data-referred")).toBe(true);
    },
  }),
];

const onTheTarget: ReadonlySet<string | undefined> = new Set([
  "TooltipFloating.root.ref",
  "TooltipFloating.style-props.margins",
  "TooltipFloating.style-props.position",
]);

export const tooltipFloatingSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "TooltipFloating",
      reference,
      fixture: floating,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("TooltipFloating", floating).filter(
      ({ id }) => !onTheTarget.has(id),
    ),
    ...own,
  ],
};
