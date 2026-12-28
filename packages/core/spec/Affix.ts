import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["position", "withSafeArea", "zIndex", "withinPortal", "portalProps", "children"],
  parts: ["root"],
  variables: ["--affix-z-index", "--affix-top", "--affix-left", "--affix-bottom", "--affix-right"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type AffixEntry = FunctionEntry<typeof reference>;

const content = "Content";

const affix = (props: Props = {}) => unbuilt("Affix", { withinPortal: false, ...props }, content);

const portalled = (props: Props = {}) => unbuilt("Affix", props, content);

const stand = fixture("Box", { id: "stand" }, "Stand");

const sharedNode = "[data-osechi-shared-portal-node]";

const sides = ["top", "left", "bottom", "right"] as const;

type Gaps = Record<(typeof sides)[number], number>;

const hundredthsWithoutNegativeZero = (pixels: number) => Math.round(pixels * 100) / 100 + 0;

function gapsOf(root: Element): Gaps {
  const { top, left, bottom, right } = root.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  return {
    top: hundredthsWithoutNegativeZero(top),
    left: hundredthsWithoutNegativeZero(left),
    bottom: hundredthsWithoutNegativeZero(clientHeight - bottom),
    right: hundredthsWithoutNegativeZero(clientWidth - right),
  };
}

function onlyIn(selector: string, classOfRoot: string): HTMLElement {
  const [found, ...others] = document.querySelectorAll<HTMLElement>(`${selector} .${classOfRoot}`);
  if (found === undefined || others.length > 0) {
    throw new Error(`${selector} holds ${others.length + (found === undefined ? 0 : 1)} roots.`);
  }
  return found;
}

const withoutSharedNodeAfter =
  (assert: AffixEntry["assert"]): AffixEntry["assert"] =>
  async (rendered) => {
    try {
      await assert(rendered);
    } finally {
      for (const node of document.querySelectorAll(sharedNode)) node.remove();
    }
  };

export const affixSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Affix",
      reference,
      fixture: affix,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Affix", affix),
    {
      id: "Affix.root.children",
      says: "children render inside the root, a div",
      about: "prop children",
      fixture: affix(),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("div");
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Affix.layout.corner",
      says: "with no position the root is fixed at the bottom right of the viewport and is no wider than its content",
      about: "part root",
      fixture: affix(),
      assert: ({ root }) => {
        expect(computed(root, "position"), "position").toBe("fixed");
        expect(gapsOf(root), "gaps").toMatchObject({ bottom: 0, right: 0 });
        expect(gapsOf(root).top, "gap above").toBeGreaterThan(0);
        expect(gapsOf(root).left, "gap before").toBeGreaterThan(0);
      },
      status: "holds",
    },
    {
      id: "Affix.layout.stays",
      says: "the root stays where it is while the page under it scrolls",
      about: "part root",
      fixture: affix({ position: { top: 20, left: 30 } }),
      assert: ({ root, container }) => {
        const tall = document.createElement("div");
        tall.style.height = "4000px";
        container.append(tall);
        const before = gapsOf(root);
        window.scrollTo(0, 500);
        try {
          expect(window.scrollY, "the page's scroll").toBe(500);
          expect(gapsOf(root), "gaps after the scroll").toMatchObject({
            top: before.top,
            left: before.left,
          });
        } finally {
          window.scrollTo(0, 0);
        }
      },
      status: "holds",
    },
    {
      id: "Affix.position.sides",
      says: "each side in position is the root's distance in pixels from that side of the viewport, 0 included",
      about: "prop position",
      fixture: affix(),
      assert: ({ root, update }) => {
        for (const side of sides) {
          update({ position: { [side]: 24 } });
          expect(gapsOf(root)[side], `${side} 24`).toBe(24);
          update({ position: { [side]: 0 } });
          expect(gapsOf(root)[side], `${side} 0`).toBe(0);
        }
      },
      status: "holds",
    },
    {
      id: "Affix.position.replaces",
      says: "a position replaces the whole default, so the sides it leaves out hold nothing, and undefined gives the default back",
      about: "prop position",
      fixture: affix({ position: { top: 10, left: 20 } }),
      assert: ({ root, update }) => {
        expect(gapsOf(root), "top and left").toMatchObject({ top: 10, left: 20 });
        expect(gapsOf(root).bottom, "gap below").toBeGreaterThan(0);
        expect(gapsOf(root).right, "gap after").toBeGreaterThan(0);
        update({ position: { bottom: 15, left: 20 } });
        expect(gapsOf(root), "bottom in place of top").toMatchObject({ bottom: 15, left: 20 });
        expect(gapsOf(root).top, "gap above").toBeGreaterThan(10);
        update({ position: undefined });
        expect(gapsOf(root), "no position").toMatchObject({ bottom: 0, right: 0 });
        expect(gapsOf(root).top, "gap above").toBeGreaterThan(10);
      },
      status: "holds",
    },
    {
      id: "Affix.position.stretches",
      says: "two opposite sides stretch the root between them",
      about: "prop position",
      fixture: affix({ position: { left: 10, right: 30, bottom: 0 } }),
      assert: ({ root }) => {
        expect(gapsOf(root), "gaps").toMatchObject({ left: 10, right: 30, bottom: 0 });
      },
      status: "holds",
    },
    {
      id: "Affix.position.scale",
      says: "a side takes each key of the spacing scale, xs to xl, as the spacing p takes for that key, each further than the one before",
      about: "prop position",
      fixture: affix(),
      assert: ({ root, update }) => {
        const gaps = ["xs", "sm", "md", "lg", "xl"].map((step) => {
          update({ p: step, position: { top: step, left: step } });
          const { top, left } = gapsOf(root);
          const spacing = Number.parseFloat(computed(root, "padding-top"));
          expect([top, left], step).toEqual([spacing, spacing]);
          return top;
        });
        expect(gaps[0], "xs").toBeGreaterThan(0);
        expect(new Set(gaps).size, "distinct gaps").toBe(gaps.length);
        expect(
          gaps.toSorted((one, other) => one - other),
          "gaps in the order of the scale",
        ).toEqual(gaps);
      },
      status: "holds",
    },
    {
      id: "Affix.position.lengths",
      says: "a side takes a CSS length, a CSS function, a custom property and digits in a string, which are pixels",
      about: "prop position",
      fixture: affix({ style: { "--spec-gap": "13px" } }),
      assert: ({ root, update }) => {
        for (const [length, pixels] of [
          ["1.5rem", 24],
          ["calc(1rem + 2px)", 18],
          ["max(12px, 0.5rem)", 12],
          ["var(--spec-gap)", 13],
          ["17", 17],
          [-5, -5],
        ] as const) {
          update({ position: { bottom: length } });
          expect(gapsOf(root).bottom, String(length)).toBe(pixels);
        }
      },
      status: "holds",
    },
    {
      id: "Affix.position.keyword",
      says: "auto lets go of a side, as leaving it out does",
      about: "prop position",
      fixture: affix({ position: { top: 12, left: "auto", right: 8 } }),
      assert: ({ root }) => {
        expect(gapsOf(root), "gaps").toMatchObject({ top: 12, right: 8 });
        expect(gapsOf(root).left, "left").toBeGreaterThan(8);
      },
      status: "holds",
    },
    {
      id: "Affix.position.empty",
      says: "position={{}} leaves the root where it is written",
      about: "prop position",
      fixture: affix({ position: {} }),
      assert: ({ root, container }) => {
        const own = root.getBoundingClientRect();
        const around = container.getBoundingClientRect();
        expect([own.top, own.left], "corner").toEqual([around.top, around.left]);
      },
      status: "holds",
    },
    {
      id: "Affix.position.right-to-left",
      says: "in a page written right to left, left in position is the right edge and right is the left edge",
      about: "prop position",
      fixture: { ...affix({ position: { top: 0, left: 12 } }), pageDir: "rtl" },
      assert: ({ root, update }) => {
        expect(gapsOf(root), "left").toMatchObject({ top: 0, right: 12 });
        update({ position: { top: 0, right: 14 } });
        expect(gapsOf(root), "right").toMatchObject({ top: 0, left: 14 });
      },
      status: "holds",
    },
    {
      id: "Affix.position.nested",
      says: "an Affix inside another takes no side and no z-index of the outer one",
      about: "prop position",
      fixture: unbuilt(
        "Affix",
        { withinPortal: false, position: { top: 40, left: 40 }, zIndex: 7 },
        [unbuilt("Affix", { withinPortal: false, "data-inner": "" }, content)],
      ),
      assert: ({ root }) => {
        const inner = root.querySelector("[data-inner]");
        if (inner === null) throw new Error("The outer Affix holds no Affix.");
        expect(computed(inner, "z-index"), "z-index").toBe("200");
        expect(gapsOf(inner), "gaps").toMatchObject({ bottom: 0, right: 0 });
        expect(gapsOf(inner).top, "gap above").toBeGreaterThan(40);
        expect(gapsOf(inner).left, "gap before").toBeGreaterThan(40);
      },
      status: "holds",
    },
    {
      id: "Affix.safe-area.none",
      says: "withSafeArea on a screen that nothing covers moves no side, and a side let go stays so",
      about: "prop withSafeArea",
      fixture: affix({ position: { top: 0, left: "md", right: "auto" }, withSafeArea: true }),
      assert: ({ root, update }) => {
        expect(gapsOf(root), "top and left").toMatchObject({ top: 0, left: 16 });
        expect(gapsOf(root).right, "right").toBeGreaterThan(16);
        update({ position: undefined });
        expect(gapsOf(root), "no position").toMatchObject({ bottom: 0, right: 0 });
        expect(gapsOf(root).top, "gap above").toBeGreaterThan(0);
      },
      status: "holds",
    },
    ...sides.map((side): AffixEntry => ({
      id: `Affix.variables.${side}`,
      says: `--affix-${side} from vars is the root's distance from the ${side} of the viewport`,
      about: `variable --affix-${side}`,
      fixture: affix({
        position: { [side]: 50 },
        vars: () => ({ root: { [`--affix-${side}`]: "11px" } }),
      }),
      assert: ({ root }) => {
        expect(gapsOf(root)[side], "gap").toBe(11);
      },
      status: "holds",
    })),
    {
      id: "Affix.z-index.default",
      says: "zIndex is 200 unless it is given",
      about: "variable --affix-z-index",
      fixture: affix(),
      assert: ({ root }) => {
        expect(computed(root, "z-index"), "default").toBe("200");
      },
      status: "holds",
    },
    {
      id: "Affix.z-index.value",
      says: "zIndex is written as given, 0 included",
      about: "prop zIndex",
      fixture: affix({ zIndex: 0 }),
      assert: ({ root, update }) => {
        expect(computed(root, "z-index"), "0").toBe("0");
        update({ zIndex: 1000 });
        expect(computed(root, "z-index"), "1000").toBe("1000");
        update({ zIndex: "auto" });
        expect(computed(root, "z-index"), "auto").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "Affix.portal.default",
      says: "an Affix given no withinPortal renders in the node that portals share",
      about: "prop withinPortal",
      fixture: stand,
      assert: withoutSharedNodeAfter(({ beside, container, classOf }) => {
        beside(portalled());
        const root = onlyIn(sharedNode, classOf({ of: "Affix", part: "root" }));
        expect(container.contains(root), "where it is written").toBe(false);
        expect(root.textContent, "children").toBe(content);
        expect(gapsOf(root), "gaps").toMatchObject({ bottom: 0, right: 0 });
      }),
      status: "holds",
    },
    {
      id: "Affix.portal.in-place",
      says: "with withinPortal={false} the root renders where it is written, whatever portalProps says",
      about: "prop withinPortal",
      fixture: affix({ portalProps: { id: "spec-portal", reuseTargetNode: false } }),
      assert: ({ root, container }) => {
        expect(container.contains(root), "where it is written").toBe(true);
        expect(document.querySelector("#spec-portal"), "a node of the portal").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Affix.portal.props",
      says: "portalProps reach the portal: the id and class of a node of its own, then a target",
      about: "prop portalProps",
      fixture: stand,
      assert: ({ beside, classOf }) => {
        const rootClass = classOf({ of: "Affix", part: "root" });
        const { update } = beside(
          portalled({
            portalProps: { id: "spec-portal", class: "spec-portal-class", reuseTargetNode: false },
          }),
        );
        expect(onlyIn("#spec-portal.spec-portal-class", rootClass).textContent, "own node").toBe(
          content,
        );
        update({ portalProps: { target: "#stand" } });
        expect(onlyIn("#stand", rootClass).textContent, "target").toBe(content);
        expect(document.querySelector("#spec-portal"), "own node after").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Affix.portal.switched",
      says: "withinPortal turned on moves the root to the portal, and turned off brings it back",
      about: "prop withinPortal",
      fixture: stand,
      assert: withoutSharedNodeAfter(({ beside, container, classOf }) => {
        const rootClass = classOf({ of: "Affix", part: "root" });
        const inPlace = () => container.querySelectorAll(`.${rootClass}`).length;
        const { update } = beside(affix());
        expect(inPlace(), "false").toBe(1);
        update({ withinPortal: true });
        expect(inPlace(), "true").toBe(0);
        expect(onlyIn(sharedNode, rootClass).textContent, "in the portal").toBe(content);
        update({ withinPortal: false });
        expect(inPlace(), "false again").toBe(1);
      }),
      status: "holds",
    },
    {
      id: "Affix.portal.test-env",
      says: 'under a provider with env="test" the root renders where it is written',
      about: "prop withinPortal",
      fixture: { ...portalled(), provider: { props: { env: "test" } } },
      assert: ({ root, container }) => {
        expect(container.contains(root), "where it is written").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Affix.theme.position",
      says: "a theme's position and zIndex replace the defaults, and the caller's position replaces the theme's",
      about: "prop position",
      fixture: {
        ...affix(),
        provider: {
          unbuilt: {
            theme: {
              components: { Affix: { defaultProps: { position: { top: 7, left: 9 }, zIndex: 5 } } },
            },
          },
        },
      },
      assert: ({ root, update }) => {
        expect(gapsOf(root), "the theme's").toMatchObject({ top: 7, left: 9 });
        expect(gapsOf(root).bottom, "gap below").toBeGreaterThan(0);
        expect(computed(root, "z-index"), "z-index").toBe("5");
        update({ position: { bottom: 3 } });
        expect(gapsOf(root).bottom, "the caller's").toBe(3);
        expect(gapsOf(root).top, "gap above").toBeGreaterThan(7);
      },
      status: "holds",
    },
  ],
};
