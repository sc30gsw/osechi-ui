import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["fullWidth", "size", "children"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const node = (props: Props = {}) =>
  unbuilt("LevelsGroup", props, [
    fixture("QuarterLevel", { year: "2022-04-11" }),
    fixture("QuarterLevel", { year: "2023-04-11" }),
  ]);

const widthsIn = ({ root }: Pick<Rendered, "root">) =>
  [...root.children].map((level) => level.getBoundingClientRect().width);

export const levelsGroupSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "LevelsGroup",
      reference,
      fixture: node,
      statuses: {
        parts: "holds",
        mod: "holds",
        "mod over the component's data attributes": "holds",
        variant: "holds",
        size: "holds",
        attributes: "holds",
        "classes as a function": "holds",
        "styles as a function": "holds",
        "style as a list": "holds",
        "style as a function": "holds",
        "static classes": "holds",
        "extend and withProps": "holds",
        "theme defaults": "holds",
        "theme classes": "holds",
        "theme styles": "holds",
      },
    }),
    ...rootPromises<typeof reference>("LevelsGroup", (props) =>
      unbuilt("LevelsGroup", props, "Levels"),
    ),
    {
      id: "LevelsGroup.layout.row",
      says: "the root is a div that puts its children side by side, 16 pixels apart, each as wide as it is",
      about: "prop children",
      fixture: node(),
      assert: (rendered) => {
        const { root } = rendered;
        rendered.container.style.width = "1216px";
        const [first, second] = [...root.children].map((level) => level.getBoundingClientRect());
        expect(root.localName, "tag").toBe("div");
        expect((second?.left ?? 0) - (first?.right ?? 0), "between").toBe(16);
        expect(second?.top, "row").toBe(first?.top);
        expect(Math.max(...widthsIn(rendered)), "widths").toBeLessThan(500);
        expect(root.hasAttribute("data-full-width"), "data-full-width").toBe(false);
      },
      status: "holds",
    },
    {
      id: "LevelsGroup.full-width.reaches",
      says: "fullWidth fills the width of the parent and shares it evenly among the children",
      about: "prop fullWidth",
      fixture: node({ fullWidth: true }),
      assert: (rendered) => {
        const { root, container, update } = rendered;
        container.style.width = "1216px";
        expect(root.getAttribute("data-full-width"), "data-full-width").toBe("");
        expect(widthsIn(rendered), "two").toEqual([600, 600]);
        update({ fullWidth: false });
        expect(Math.max(...widthsIn(rendered)), "false").toBeLessThan(500);
      },
      status: "holds",
    },
    {
      id: "LevelsGroup.size.data-alone",
      says: "size is written as data-size and sizes nothing",
      about: "prop size",
      fixture: node(),
      assert: (rendered) => {
        const { root, update } = rendered;
        const before = widthsIn(rendered);
        update({ size: "xl" });
        expect(root.getAttribute("data-size"), "data-size").toBe("xl");
        expect(widthsIn(rendered), "widths").toEqual(before);
      },
      status: "holds",
    },
    {
      id: "LevelsGroup.unstyled.reaches",
      says: "unstyled drops the row, and keeps the stable class",
      about: "every part",
      fixture: node({ unstyled: true, fullWidth: true }),
      assert: ({ root, classOf }) => {
        expect(computed(root, "display")).toBe("block");
        expect(root.classList.contains(classOf({ part: "root" })), "class").toBe(true);
      },
      status: "holds",
    },
  ],
};
