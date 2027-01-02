import { expect } from "vite-plus/test";
import {
  atRest,
  computed,
  computedAs,
  drawnUntil,
  framesDrawn,
  paletteNames,
  pixelsInRem,
  systemColor,
  testColours,
  unbuilt,
} from "#/spec/fixtures.ts";
import type { FunctionSpec, Node, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: ["status", "label", "value", "size", "color"],
  parts: ["root", "svg", "ring", "arc", "disc", "symbol"],
  variables: ["--status-icon-size", "--status-icon-color", "--status-icon-symbol-color"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const { salmon, olive } = testColours;
const { renderRoot: _renderRoot, ...statuses } = layoutStatuses;

const icon = (props: Props = {}): Node<"StatusIcon"> =>
  unbuilt("StatusIcon", { status: "running", label: "Upload", ...props });

const slow = { "transition-duration": "2s" };

const shapes = [
  "ring",
  "dashedRing",
  "turningArc",
  "filledArc",
  "disc",
  "check",
  "mark",
  "cross",
] as const;
type Shape = (typeof shapes)[number];

const drawnFor = [
  [{ status: "waiting" }, ["ring"]],
  [{ status: "running" }, ["turningArc"]],
  [{ status: "running", value: 40 }, ["ring", "filledArc"]],
  [{ status: "done" }, ["disc", "check"]],
  [{ status: "failed" }, ["disc", "mark"]],
  [{ status: "cancelled" }, ["dashedRing", "cross"]],
] as const satisfies readonly (readonly [Props, readonly Shape[]])[];

const shapeOf = (root: Element, name: Shape): Element => {
  const shape = root.querySelector("svg")?.children[shapes.indexOf(name)];
  if (shape === undefined) throw new Error(`the icon draws no ${name}`);
  return shape;
};

const opacityProperty = (name: Shape) => (name === "disc" ? "fill-opacity" : "stroke-opacity");

const opacityOf = (root: Element, name: Shape) =>
  Number(computed(shapeOf(root, name), opacityProperty(name)));

const shownIn = (root: Element) => shapes.filter((name) => opacityOf(root, name) > 0);

const moving = (root: Element, name: Shape) =>
  shapeOf(root, name)
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);

const movedProperties = (root: Element, name: Shape) =>
  moving(root, name).map(({ transitionProperty }) => transitionProperty);

const turnOf = (root: Element) => {
  const turn = shapeOf(root, "turningArc")
    .getAnimations()
    .find((animation) => animation instanceof CSSAnimation);
  if (turn === undefined) throw new Error("the arc has no animation");
  return turn;
};

const firstDash = (root: Element, name: Shape) =>
  Number.parseFloat(computed(shapeOf(root, name), "stroke-dasharray"));

const read = (root: Element) =>
  ["role", "aria-label", "aria-hidden", "aria-valuenow", "aria-valuetext"].map((name) =>
    root.getAttribute(name),
  );

const drawingOf = (root: Element, name: Shape) =>
  moving(root, name)
    .find(({ transitionProperty }) => transitionProperty === "stroke-dashoffset")
    ?.effect?.getTiming();

const ownColour = { "--status-icon-color": olive };

const bounceOf = (root: Element) => root.querySelector("svg")?.getAnimations()[0];

const settlingOf = (root: Element) => bounceOf(root)?.effect?.getTiming();

async function becomes({ update }: Rendered, props: Props): Promise<void> {
  update(props);
  await atRest();
}

export const statusIconSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "StatusIcon",
      reference,
      fixture: icon,
      statuses: { ...statuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("StatusIcon", icon),
    {
      id: "StatusIcon.status.shapes",
      says: "each status draws shapes of its own, so that none is told by its colour alone: a ring, an arc, a disc with a check, a disc with an exclamation mark, and a dashed ring with a cross",
      about: "prop status",
      fixture: icon({ status: "waiting" }),
      assert: async (rendered) => {
        for (const [props, drawn] of drawnFor) {
          await becomes(rendered, { value: undefined, ...props });
          expect(shownIn(rendered.root), JSON.stringify(props)).toEqual(drawn);
          expect(rendered.root.dataset["status"], "data-status").toBe(props.status);
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.size",
      says: "the icon keeps its size in every status",
      about: "prop status",
      fixture: icon({ status: "waiting" }),
      assert: async (rendered) => {
        for (const [props] of drawnFor) {
          await becomes(rendered, { value: undefined, ...props });
          const { width, height } = rendered.root.getBoundingClientRect();
          expect([width, height], JSON.stringify(props)).toEqual([24, 24]);
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.first",
      says: "the first status shows at once, done with its whole check",
      about: "prop status",
      fixture: icon({ status: "done" }),
      assert: ({ root }) => {
        expect(shownIn(root), "shown").toEqual(["disc", "check"]);
        expect(computed(shapeOf(root, "check"), "stroke-dashoffset"), "the check").toBe("0px");
        for (const name of shapes) expect(moving(root, name), name).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.closes",
      says: "from running to done the arc closes to a ring, then the disc shows and the check is drawn once",
      about: "prop status",
      fixture: icon({ status: "running" }),
      assert: async (rendered) => {
        const { root, update } = rendered;
        await framesDrawn();
        expect(firstDash(root, "turningArc"), "running").toBe(30);
        update({ status: "done" });
        expect(opacityOf(root, "turningArc"), "the arc still shows").toBe(1);
        expect(opacityOf(root, "check"), "the check waits").toBe(0);
        expect(movedProperties(root, "turningArc"), "the arc").toContain("stroke-dasharray");
        expect(drawingOf(root, "check"), "the check").toMatchObject({ delay: 250, duration: 250 });
        const showing = moving(root, "check").find(
          ({ transitionProperty }) => transitionProperty === "stroke-opacity",
        );
        expect(showing?.effect?.getTiming(), "the check is not faint").toMatchObject({
          delay: 250,
          duration: 0,
        });
        expect(settlingOf(root), "the bounce").toMatchObject({ delay: 500, duration: 250 });
        await atRest();
        expect(shownIn(root), "done").toEqual(["disc", "check"]);
        expect(firstDash(root, "turningArc"), "closed").toBe(100);
        await becomes(rendered, { label: "Saved" });
        expect(shownIn(root), "another prop").toEqual(["disc", "check"]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.closes-from-value",
      says: "from running with a value to done the ring fills from that value",
      about: "prop value",
      fixture: icon({ status: "running", value: 40 }),
      assert: async ({ root, update }) => {
        await framesDrawn();
        update({ status: "done" });
        expect(opacityOf(root, "filledArc"), "still shown").toBe(1);
        expect(firstDash(root, "filledArc"), "at first").toBeLessThan(60);
        await atRest();
        expect(firstDash(root, "filledArc"), "at last").toBe(100);
        expect(shownIn(root), "done").toEqual(["disc", "check"]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.fades",
      says: "every other change fades its shapes in 100 milliseconds",
      about: "prop status",
      fixture: icon({ status: "waiting" }),
      assert: async (rendered) => {
        const { root, update } = rendered;
        await framesDrawn();
        for (const status of ["done", "failed", "cancelled", "waiting", "failed", "done"]) {
          update({ status });
          const moves = shapes.flatMap((name) =>
            moving(root, name).filter(
              ({ transitionProperty }) => transitionProperty === opacityProperty(name),
            ),
          );
          expect(moves.length, status).toBeGreaterThan(0);
          for (const { effect } of moves)
            expect(effect?.getTiming(), status).toMatchObject({ delay: 0, duration: 100 });
          await atRest();
        }
        for (const status of ["running", "done"]) {
          update({ status });
          await atRest();
        }
        update({ status: "running" });
        expect(firstDash(root, "turningArc"), "the arc of a retry").toBe(30);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.draws",
      says: "a change to done, failed or cancelled draws its symbol, then the icon bounces once and keeps its size",
      about: "part symbol",
      fixture: icon({ status: "waiting" }),
      assert: async (rendered) => {
        const { root, at, update } = rendered;
        await framesDrawn();
        expect(settlingOf(root), "at first").toBeUndefined();
        for (const [status, symbol] of [
          ["failed", "mark"],
          ["cancelled", "cross"],
          ["done", "check"],
          ["failed", "mark"],
        ] as const) {
          update({ status });
          expect(drawingOf(root, symbol), status).toMatchObject({ delay: 0, duration: 250 });
          expect(settlingOf(root), `${status} settles`).toMatchObject({
            delay: 250,
            duration: 250,
            iterations: 1,
          });
          expect(root.getBoundingClientRect().width, `${status} keeps its place`).toBe(24);
          await atRest();
          expect(at({ part: "svg" }).getBoundingClientRect().width, `${status} at rest`).toBe(24);
          expect(computed(shapeOf(root, symbol), "stroke-dashoffset"), "whole").toBe("0px");
        }
        bounceOf(root)?.finish();
        await framesDrawn();
        root.style.display = "none";
        await framesDrawn();
        root.style.display = "";
        await framesDrawn();
        expect(settlingOf(root), "hidden and shown again").toBeUndefined();
        for (const status of ["running", "waiting"]) {
          update({ status });
          expect(settlingOf(root), status).toBeUndefined();
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.interrupted",
      says: "a change that comes during another one starts from what shows",
      about: "prop status",
      fixture: icon({ status: "waiting", styles: { ring: slow, disc: slow, symbol: slow } }),
      assert: async ({ root, update }) => {
        const opacities = () =>
          (["ring", "disc", "mark"] as const).map((name) => opacityOf(root, name));
        await framesDrawn();
        update({ status: "failed" });
        await drawnUntil(() => opacityOf(root, "ring") < 0.8, "the ring does not fade");
        const before = opacities();
        update({ status: "waiting" });
        for (const [index, opacity] of opacities().entries())
          expect(opacity, shapes[index]).toBeCloseTo(before[index] ?? Number.NaN, 1);
        await atRest();
        expect(shownIn(root), "waiting again").toEqual(["ring"]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.turns",
      says: "only a running icon turns, and its arc keeps its angle while it goes",
      about: "part arc",
      fixture: icon({ status: "running" }),
      assert: async (rendered) => {
        const { root, update } = rendered;
        expect(turnOf(root).playState, "running").toBe("running");
        turnOf(root).currentTime = 200;
        await framesDrawn();
        for (const props of [{ status: "done" }, { status: "waiting" }, { status: "failed" }]) {
          update(props);
          const angle = computed(shapeOf(root, "turningArc"), "transform");
          expect(turnOf(root).playState, props.status).toBe("paused");
          await atRest();
          expect(computed(shapeOf(root, "turningArc"), "transform"), props.status).toBe(angle);
          expect(angle, props.status).not.toBe("none");
        }
        await becomes(rendered, { status: "running" });
        expect(turnOf(root).playState, "running again").toBe("running");
        await becomes(rendered, { value: 40 });
        expect(turnOf(root).playState, "with a value").toBe("paused");
      },
      status: "holds",
    },
    {
      id: "StatusIcon.status.reduced-motion",
      says: "with reduced motion a running icon is a still arc and every change shows at once",
      about: "prop status",
      fixture: icon({ status: "running" }),
      media: { reducedMotion: true },
      assert: async ({ root, update }) => {
        await framesDrawn();
        for (const [props, drawn] of [...drawnFor, drawnFor[1], drawnFor[3]]) {
          update({ value: undefined, ...props });
          expect(shownIn(root), JSON.stringify(props)).toEqual(drawn);
          expect(root.getAnimations({ subtree: true }), JSON.stringify(props)).toEqual([]);
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.value.fill",
      says: "while running, value fills the ring from its top to that percentage, and one outside 0 to 100 fills to the nearest end",
      about: "prop value",
      fixture: icon({ value: 40 }),
      assert: async (rendered) => {
        const { root } = rendered;
        const arc = shapeOf(root, "filledArc");
        if (!(arc instanceof SVGPathElement)) throw new Error("the arc is no path");
        const { x, y } = arc.getPointAtLength(0);
        expect([Math.round(x), Math.round(y)], "the start").toEqual([12, 2]);
        for (const [value, share] of [
          [40, 40],
          [0, 0],
          [75, 75],
          [-10, 0],
          [150, 100],
          [Number.NaN, 0],
        ] as const) {
          await becomes(rendered, { value });
          expect(firstDash(root, "filledArc"), `value ${value}`).toBe(share);
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.value.read",
      says: "while running, an icon with a label and a value is a progressbar that reads the value as percent, and in every other status it is an image",
      about: "prop value",
      fixture: icon({ value: 40 }),
      assert: ({ root, update }) => {
        expect(read(root), "40").toEqual(["progressbar", "Upload", null, "40", "40%"]);
        update({ value: 150 });
        expect(read(root), "150").toEqual(["progressbar", "Upload", null, "100", "100%"]);
        update({ value: 100 / 3 });
        expect(read(root)[4], "a third").toBe("33%");
        for (const status of ["waiting", "done", "failed", "cancelled"]) {
          update({ status });
          expect(read(root), status).toEqual(["img", "Upload", null, null, null]);
        }
        update({ status: "running", label: undefined });
        expect(read(root), "no label").toEqual([null, null, "true", null, null]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.label.name",
      says: "label names the icon as an image, as an aria-label or an aria-labelledby does, as a prop or in attributes, and without a name the icon is hidden from assistive technology",
      about: "prop label",
      fixture: icon({ label: "Upload done", status: "done" }),
      assert: ({ root, update }) => {
        expect(read(root).slice(0, 3), "label").toEqual(["img", "Upload done", null]);
        for (const label of [undefined, ""]) {
          update({ label });
          expect(root.getAttribute("role"), `label ${String(label)}`).toBeNull();
          expect(root.getAttribute("aria-hidden"), `label ${String(label)}`).toBe("true");
        }
        update({ label: undefined, "aria-label": "Given" });
        expect(read(root).slice(0, 3), "aria-label").toEqual(["img", "Given", null]);
        update({ "aria-label": undefined, "aria-labelledby": "title" });
        expect(read(root).slice(0, 3), "aria-labelledby").toEqual(["img", null, null]);
        update({ "aria-labelledby": undefined, attributes: { root: { "aria-label": "Given" } } });
        expect(read(root).slice(0, 3), "aria-label in attributes").toEqual(["img", "Given", null]);
        update({ attributes: { root: { "aria-labelledby": "title" } } });
        expect(read(root).slice(0, 3), "aria-labelledby in attributes").toEqual([
          "img",
          null,
          null,
        ]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.ref.once",
      says: "a ref hears of the icon once, and not again when the icon becomes a progressbar or an image",
      about: "every part",
      fixture: icon({ status: "waiting", value: 40 }),
      assert: ({ beside }) => {
        const heard: unknown[] = [];
        const { update } = beside(
          icon({ status: "waiting", value: 40, ref: (element: unknown) => heard.push(element) }),
        );
        for (const status of ["running", "done", "running", "failed"]) update({ status });
        expect(heard).toHaveLength(1);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.label.silent",
      says: "a change of status is not announced: the icon is no live region and holds no text",
      about: "prop label",
      fixture: icon({ status: "running" }),
      assert: ({ root, update }) => {
        for (const [props] of drawnFor) {
          update({ value: undefined, ...props });
          expect(root.hasAttribute("aria-live"), JSON.stringify(props)).toBe(false);
          expect(["status", "alert", "log"], "role").not.toContain(root.getAttribute("role"));
          expect(root.textContent, "text").toBe("");
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.accessibility.axe",
      says: "an icon with a label, one with a label and a value and one without a label have no accessibility violation",
      about: "every part",
      fixture: icon({ status: "done" }),
      assert: async ({ axe, beside }) => {
        beside(icon({ value: 40 }));
        beside(icon({ label: undefined }));
        expect(await axe(), "violations").toEqual([]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.svg.hidden",
      says: "the drawing is hidden from assistive technology",
      about: "part svg",
      fixture: icon(),
      assert: ({ at }) => {
        expect(at({ part: "svg" }).getAttribute("aria-hidden")).toBe("true");
      },
      status: "holds",
    },
    {
      id: "StatusIcon.size.scale",
      says: "size is a key of the loader-size scale, md unless given, a number of pixels or a CSS length, and the drawing fills it",
      about: "prop size",
      fixture: icon(),
      assert: ({ root, at, update }) => {
        for (const [size, width] of [
          [undefined, 24],
          ["xs", 12],
          ["sm", 16],
          ["md", 24],
          ["lg", 32],
          ["xl", 40],
          [50, 50],
          ["3rem", 48],
        ] as const) {
          update({ size });
          for (const element of [root, at({ part: "svg" })]) {
            const box = element.getBoundingClientRect();
            expect([box.width, box.height], String(size)).toEqual([width, width]);
          }
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.size.variable",
      says: "size sets --status-icon-size, and the variable alone sizes the icon",
      about: "variable --status-icon-size",
      fixture: icon({ size: 50 }),
      assert: ({ root, update }) => {
        expect(computed(root, "--status-icon-size"), "size 50").toBe(pixelsInRem(50));
        update({ size: undefined, style: { "--status-icon-size": "30px" } });
        expect(root.getBoundingClientRect().width, "the variable").toBe(30);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.color.value",
      says: "color paints the shapes of every status: a palette, one of its shades or any CSS colour",
      about: "prop color",
      fixture: icon({ status: "waiting" }),
      assert: async (rendered) => {
        const { root } = rendered;
        const painted = () => [
          ...(["ring", "dashedRing", "turningArc", "filledArc", "cross"] as const).map((name) =>
            computed(shapeOf(root, name), "stroke"),
          ),
          computed(shapeOf(root, "disc"), "fill"),
        ];
        const paint = async (color: string | undefined) => {
          await becomes(rendered, { color });
          const [first, ...others] = painted();
          expect(new Set(others), `one colour for ${String(color)}`).toEqual(new Set([first]));
          return first;
        };
        const colours = new Map<string, string | undefined>();
        for (const name of paletteNames) colours.set(name, await paint(name));
        expect(new Set(colours.values()).size, "palettes").toBe(paletteNames.length);
        for (const [props] of drawnFor) {
          await becomes(rendered, { value: undefined, ...props });
          expect(await paint("blue"), props.status).toBe(colours.get("blue"));
        }
        expect(await paint("red.2"), "red.2").not.toBe(colours.get("red"));
        expect(await paint(salmon), "a CSS colour").toBe(salmon);
      },
      status: "holds",
    },
    ...(
      [
        ["status", "without color", {}],
        ["primary-shade", "under a theme's primaryShade", { primaryShade: 9 }],
        ["white-text", "under a theme without autoContrast", { autoContrast: false }],
      ] as const
    ).map(([id, when, theme]) => ({
      id: `StatusIcon.color.${id}` as const,
      says: `${when}, done is as color="green", failed as color="red", running has the primary palette, and waiting and cancelled share one colour of their own`,
      about: "prop color" as const,
      fixture: { ...icon({ status: "waiting" }), provider: { props: { theme } } },
      assert: async (rendered: Rendered) => {
        const { root } = rendered;
        const painted = async (props: Props) => {
          await becomes(rendered, props);
          return {
            disc: computed(shapeOf(root, "disc"), "fill"),
            symbol: computed(shapeOf(root, "check"), "stroke"),
          };
        };
        const grey = await painted({ status: "waiting", color: undefined });
        expect(await painted({ status: "cancelled" }), "cancelled").toEqual(grey);
        for (const [status, color] of [
          ["running", "blue"],
          ["done", "green"],
          ["failed", "red"],
        ] as const) {
          const unset = await painted({ status, color: undefined });
          expect(unset, status).toEqual(await painted({ status, color }));
          expect(unset.disc, `${status} is not grey`).not.toBe(grey.disc);
        }
      },
      status: "holds" as const,
    })),
    {
      id: "StatusIcon.color.variable",
      says: "--status-icon-color paints the shapes of every status, from the icon's style or from a page's own class",
      about: "variable --status-icon-color",
      fixture: icon({ style: ownColour }),
      assert: async (rendered) => {
        const { root } = rendered;
        const sheet = document.createElement("style");
        sheet.textContent = `.spec-own-colour{--status-icon-color:${salmon}}`;
        document.head.append(sheet);
        try {
          for (const [props] of drawnFor) {
            await becomes(rendered, { class: undefined, style: ownColour, ...props });
            expect(computed(shapeOf(root, "turningArc"), "stroke"), props.status).toBe(olive);
            expect(computed(shapeOf(root, "disc"), "fill"), props.status).toBe(olive);
            await becomes(rendered, { class: "spec-own-colour", style: undefined });
            expect(computed(shapeOf(root, "disc"), "fill"), props.status).toBe(salmon);
          }
        } finally {
          sheet.remove();
        }
      },
      status: "holds",
    },
    {
      id: "StatusIcon.color.symbol",
      says: "the symbol on the disc has the text colour of a solid color, and --status-icon-symbol-color paints it",
      about: "variable --status-icon-symbol-color",
      fixture: icon({ status: "done", color: "#ffec99" }),
      assert: async (rendered) => {
        const onTheDisc = () =>
          (["check", "mark"] as const).map((name) =>
            computed(shapeOf(rendered.root, name), "stroke"),
          );
        const black = computedAs("color", "color(srgb-linear 0 0 0)");
        const white = computedAs("color", "color(srgb-linear 1 1 1)");
        expect(onTheDisc(), "on a light colour").toEqual([black, black]);
        await becomes(rendered, { color: "#1b1b1b" });
        expect(onTheDisc(), "on a dark colour").toEqual([white, white]);
        await becomes(rendered, { style: { "--status-icon-symbol-color": olive } });
        expect(onTheDisc(), "the variable").toEqual([olive, olive]);
      },
      status: "holds",
    },
    {
      id: "StatusIcon.disc.forced-colors",
      says: "with forced colours the shapes take the page's text colour and the symbol on the disc the page's own colour",
      about: "part disc",
      fixture: icon({ status: "done", color: salmon }),
      media: { forcedColors: true },
      assert: ({ root }) => {
        const text = systemColor("CanvasText");
        for (const name of ["ring", "dashedRing", "turningArc", "filledArc", "cross"] as const)
          expect(computed(shapeOf(root, name), "stroke"), name).toBe(text);
        expect(computed(shapeOf(root, "disc"), "fill"), "the disc").toBe(text);
        for (const name of ["check", "mark"] as const)
          expect(computed(shapeOf(root, name), "stroke"), name).toBe(systemColor("Canvas"));
      },
      status: "holds",
    },
    {
      id: "StatusIcon.unstyled.keeps",
      says: "unstyled drops the motion and keeps the shapes of each status, size and color",
      about: "every part",
      fixture: icon({ unstyled: true, size: 50, color: salmon }),
      assert: ({ root, at, update }) => {
        const box = at({ part: "svg" }).getBoundingClientRect();
        expect([box.width, box.height], "size").toEqual([50, 50]);
        for (const [props, drawn] of drawnFor) {
          update({ value: undefined, ...props });
          expect(shownIn(root), JSON.stringify(props)).toEqual(drawn);
          expect(root.getAnimations({ subtree: true }), JSON.stringify(props)).toEqual([]);
        }
        expect(computed(shapeOf(root, "disc"), "fill"), "color").toBe(salmon);
        for (const [props] of drawnFor) {
          update({ color: undefined, value: undefined, ...props });
          expect(computed(shapeOf(root, "disc"), "fill"), "no color").toBe(computed(root, "color"));
        }
      },
      status: "holds",
    },
  ],
};
