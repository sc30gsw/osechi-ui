import { expect } from "vite-plus/test";
import { atRest, framesDrawn, unbuilt } from "#/spec/fixtures.ts";
import type { Fixture, Props, Rendered } from "#/spec/format.ts";
import {
  arrowOf,
  boxOf,
  dropdownOf,
  near,
  opened,
  popover,
  type PopoverEntry,
  shows,
  sized,
  soon,
} from "#/spec/popover-reference.ts";
import type { FloatingRoom } from "#/src/floating-middlewares.ts";

const held = (entry: Omit<PopoverEntry, "status">): PopoverEntry => ({
  ...entry,
  status: "holds",
});

const sides = ["top", "right", "bottom", "left"] as const;
const aligns = ["", "-start", "-end"] as const;

type Side = (typeof sides)[number];
type Align = (typeof aligns)[number];

function beside(around: DOMRect, size: DOMRect, side: Side, align: Align) {
  const across = side === "top" || side === "bottom";
  const along = {
    "": across
      ? around.left + (around.width - size.width) / 2
      : around.top + (around.height - size.height) / 2,
    "-start": across ? around.left : around.top,
    "-end": across ? around.right - size.width : around.bottom - size.height,
  }[align];
  return {
    top: { top: around.top - 8 - size.height, left: along },
    bottom: { top: around.bottom + 8, left: along },
    left: { left: around.left - 8 - size.width, top: along },
    right: { left: around.right + 8, top: along },
  }[side];
}

const isBeside = (rendered: Rendered, side: Side, align: Align) =>
  soon(() => {
    const dropdown = boxOf(dropdownOf(rendered));
    const { left, top } = beside(boxOf(rendered.root), dropdown, side, align);
    expect({ left: dropdown.left, top: dropdown.top }, `${side}${align}`).toEqual({
      left: near(left),
      top: near(top),
    });
  });

const isOn = (rendered: Rendered, position: string) =>
  soon(() => expect(dropdownOf(rendered).dataset.position, "data-position").toBe(position));

async function reopen(rendered: Rendered, props: Props = {}): Promise<void> {
  rendered.update({ opened: false });
  await shows(rendered, false);
  rendered.update({ ...props, opened: true });
  await shows(rendered);
}

const leftOf = (rendered: Rendered, wanted: () => number) =>
  soon(() => expect(boxOf(dropdownOf(rendered)).left, "its left").toEqual(near(wanted())));

const gapBelow = (rendered: Rendered, pixels: number) =>
  soon(() =>
    expect(boxOf(dropdownOf(rendered)).top - boxOf(rendered.root).bottom, "the gap").toEqual(
      near(pixels),
    ),
  );

const centre = (box: DOMRect) => box.left + box.width / 2;

const rooms: FloatingRoom[] = [];

const roomSeen = (room: FloatingRoom) => void rooms.push(room);

const mostCallsWithoutAFrame = 200;

const callsOf = { sinceAFrame: 0, most: 0, turns: 0, on: "" };

function tallerThanTheRoom({ availableHeight, elements, placement }: FloatingRoom): void {
  if (callsOf.on !== placement) callsOf.turns += 1;
  callsOf.on = placement;
  callsOf.sinceAFrame += 1;
  callsOf.most = Math.max(callsOf.most, callsOf.sinceAFrame);
  if (callsOf.sinceAFrame > mostCallsWithoutAFrame) return;
  requestAnimationFrame(() => (callsOf.sinceAFrame = 0));
  elements.floating.style.height = `${availableHeight + 16}px`;
}

const small = { content: [sized(60, 30)] };

const nearTheBottom = { at: { left: 150, top: 5000 } };

function atTheBottom({ root }: Rendered): void {
  root.style.top = `${window.innerHeight - 60}px`;
}

const tooTall = { apply: tallerThanTheRoom };

const overflowing = (id: string, keeps: string, props: Props): PopoverEntry =>
  held({
    id: `Popover.position.size-apply-overflows-${id}`,
    says: `a dropdown that apply makes taller than its room, where the other side has a little more, ${keeps} one side while the page goes on drawing`,
    about: "prop middlewares",
    fixture: opened({ middlewares: { size: tooTall }, ...props }, small),
    assert: async (rendered) => {
      const { root } = rendered;
      root.style.top = `${(window.innerHeight - root.offsetHeight) / 2 + 10}px`;
      await reopen(rendered);
      await framesDrawn(60);
      expect(callsOf.most, "calls before the page draws").toBeLessThan(50);
      const { turns } = callsOf;
      await framesDrawn(60);
      expect(callsOf.turns, "changes of its side once it is at rest").toBe(turns);
      const { bottom } = boxOf(dropdownOf(rendered));
      expect(dropdownOf(rendered).dataset.position, "its side").toBe(
        bottom < boxOf(root).top ? "top" : "bottom",
      );
      const middlewares = props["middlewares"] ?? { size: tooTall };
      rendered.update({ middlewares: { flip: false, size: tooTall } });
      if (props["preventPositionChangeWhenVisible"] === false) await isOn(rendered, "bottom");
      rendered.update({ middlewares });
      for (const top of [window.innerHeight - 60, 10]) {
        for (let left = 100; left < 110; left += 1) {
          root.style.top = `${top}px`;
          root.style.left = `${left}px`;
          window.dispatchEvent(new Event("resize"));
          await framesDrawn(1);
        }
      }
      if (props["preventPositionChangeWhenVisible"] === false) await isOn(rendered, "bottom");
      rendered.update({ position: "right" });
      await isOn(rendered, "right");
    },
  });

const placed: readonly PopoverEntry[] = [
  held({
    id: "Popover.position.sides",
    says: "each of the twelve positions puts the dropdown 8px from that side of the target with that alignment, and data-position names it",
    about: "prop position",
    fixture: opened({}, small),
    assert: async (rendered) => {
      await shows(rendered);
      for (const side of sides) {
        for (const align of aligns) {
          rendered.update({ position: `${side}${align}` });
          await isBeside(rendered, side, align);
          await isOn(rendered, `${side}${align}`);
        }
      }
    },
  }),
  held({
    id: "Popover.position.right-to-left",
    says: "in a right-to-left page left and right change sides, and start and end follow the direction",
    about: "prop position",
    fixture: {
      ...unbuilt("DirectionProvider", {}, [popover({ opened: true, position: "left" }, small)]),
      pageDir: "rtl",
    } as Fixture,
    assert: async (rendered) => {
      await shows(rendered);
      await isBeside(rendered, "right", "");
      rendered.update({ position: "right" }, 1);
      await isBeside(rendered, "left", "");
      rendered.update({ position: "bottom-start" }, 1);
      await isBeside(rendered, "bottom", "-end");
      rendered.update({ position: "bottom-end" }, 1);
      await isBeside(rendered, "bottom", "-start");
    },
  }),
  held({
    id: "Popover.position.offset",
    says: "offset given a number is the gap between the target and the dropdown",
    about: "prop offset",
    fixture: opened({ offset: 30 }),
    assert: async (rendered) => {
      await gapBelow(rendered, 30);
      rendered.update({ offset: 0 });
      await gapBelow(rendered, 0);
    },
  }),
  held({
    id: "Popover.position.offset-axes",
    says: "offset given mainAxis, crossAxis and alignmentAxis moves the dropdown along each, and an arrow adds nothing to it",
    about: "prop offset",
    fixture: opened(
      { position: "bottom-start", withArrow: true, offset: { mainAxis: 20, crossAxis: 10 } },
      small,
    ),
    assert: async (rendered) => {
      await gapBelow(rendered, 20);
      await leftOf(rendered, () => boxOf(rendered.root).left + 10);
      rendered.update({ position: "bottom-end", offset: { mainAxis: 5, alignmentAxis: 7 } });
      await gapBelow(rendered, 5);
      await leftOf(
        rendered,
        () => boxOf(rendered.root).right - 7 - boxOf(dropdownOf(rendered)).width,
      );
    },
  }),
  held({
    id: "Popover.position.flip",
    says: "it opens on the other side when its own has no room, and middlewares={{ flip: false }} keeps it on its own",
    about: "prop middlewares",
    decision: "Q530",
    fixture: opened({ hideDetached: false }, nearTheBottom),
    assert: async (rendered) => {
      atTheBottom(rendered);
      await reopen(rendered);
      await isOn(rendered, "top");
      await reopen(rendered, { middlewares: { flip: false } });
      await isOn(rendered, "bottom");
    },
  }),
  held({
    id: "Popover.position.flip-only-when-better",
    says: "with no room on either side it stays on the side position names",
    about: "prop middlewares",
    fixture: opened({ middlewares: { shift: false } }, { content: [sized(100, 5000)] }),
    assert: async (rendered) => {
      await shows(rendered);
      await isOn(rendered, "bottom");
    },
  }),
  held({
    id: "Popover.position.shift",
    says: "one that would run off the page slides back to 5px of its edge, no further than its target, and middlewares={{ shift: false }} lets it run off",
    about: "prop middlewares",
    decision: "Q530",
    fixture: opened({}, { at: { left: 10, top: 300 }, content: [sized(200)] }),
    assert: async (rendered) => {
      await leftOf(rendered, () => 5);
      rendered.root.style.left = "-97px";
      await reopen(rendered);
      await leftOf(rendered, () => boxOf(rendered.root).right);
      await reopen(rendered, { middlewares: { shift: false } });
      await leftOf(
        rendered,
        () => centre(boxOf(rendered.root)) - boxOf(dropdownOf(rendered)).width / 2,
      );
    },
  }),
  held({
    id: "Popover.position.padding",
    says: "a padding given to flip or shift in middlewares is the space it keeps to the edge of the page",
    about: "prop middlewares",
    fixture: opened(
      { middlewares: { shift: { padding: 20 } } },
      { at: { left: 10, top: 300 }, content: [sized(200)] },
    ),
    assert: async (rendered) => {
      await leftOf(rendered, () => 20);
      const { height } = boxOf(dropdownOf(rendered));
      rendered.root.style.top = `${window.innerHeight - 40 - 8 - height - 10}px`;
      await reopen(rendered);
      await isOn(rendered, "bottom");
      await reopen(rendered, { middlewares: { flip: { padding: 20 } } });
      await isOn(rendered, "top");
    },
  }),
  held({
    id: "Popover.position.fallbacks",
    says: "fallbackPlacements in middlewares.flip are the positions it tries, in order, when its own has no room",
    about: "prop middlewares",
    fixture: opened(
      { middlewares: { flip: { fallbackPlacements: ["right-end", "top"] } } },
      { at: nearTheBottom.at, content: [sized(60, 30)] },
    ),
    assert: async (rendered) => {
      atTheBottom(rendered);
      await reopen(rendered);
      await isOn(rendered, "right-end");
      await reopen(rendered, { middlewares: { flip: { mainAxis: false } } });
      await isOn(rendered, "bottom");
    },
  }),
  held({
    id: "Popover.position.shift-axes",
    says: "in middlewares.shift, mainAxis false stops the slide along the target and crossAxis lets the dropdown slide over it",
    about: "prop middlewares",
    fixture: opened(
      { hideDetached: false, middlewares: { flip: false, shift: { crossAxis: true } } },
      { at: { left: 10, top: 300 }, content: [sized(200)] },
    ),
    assert: async (rendered) => {
      atTheBottom(rendered);
      await reopen(rendered);
      await soon(() =>
        expect(boxOf(dropdownOf(rendered)).bottom, "its bottom").toEqual(
          near(window.innerHeight - 5),
        ),
      );
      rendered.root.style.top = "300px";
      await reopen(rendered, { middlewares: { shift: { mainAxis: false } } });
      await leftOf(
        rendered,
        () => centre(boxOf(rendered.root)) - boxOf(dropdownOf(rendered)).width / 2,
      );
    },
  }),
  held({
    id: "Popover.position.shift-target-width",
    says: 'one with width="target" above or below its target does not slide',
    about: "prop width",
    fixture: opened({ width: "target" }, { at: { left: -20, top: 300 }, content: "Content" }),
    assert: async (rendered) => {
      await shows(rendered);
      await leftOf(rendered, () => -20);
    },
  }),
  held({
    id: "Popover.position.inline",
    says: "on a target that wraps over lines, middlewares={{ inline: true }} puts it under the last line and not under the box around all of them",
    about: "prop middlewares",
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
          "Popover",
          {
            opened: true,
            withinPortal: false,
            transitionProps: { duration: 0 },
            middlewares: { inline: true },
          },
          [
            unbuilt("PopoverTarget", {}, [
              unbuilt(
                "Box",
                { component: "span", role: "button", tabindex: 0 },
                "aaaaaaaaa aaaaaaaaa aa",
              ),
            ]),
            unbuilt("PopoverDropdown", {}, [sized(40, 30)]),
          ],
        ),
      ],
    ),
    assert: async (rendered) => {
      await shows(rendered);
      const span = rendered.root.querySelector("span");
      const last = [...(span?.getClientRects() ?? [])].at(-1);
      if (last === undefined) throw new Error("the target has no line.");
      const middle = () => centre(boxOf(dropdownOf(rendered)));
      await soon(() => expect(middle(), "its middle").toEqual(near(centre(last))));
    },
  }),
  held({
    id: "Popover.position.size",
    says: "middlewares={{ size: true }} keeps the dropdown inside the room it has",
    about: "prop middlewares",
    fixture: opened({ middlewares: { size: true } }, { content: [sized(100, 5000)] }),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => {
        const { top, bottom } = boxOf(dropdownOf(rendered));
        expect(top, "its top").toEqual(near(348));
        expect(bottom, "its bottom").toEqual(near(window.innerHeight));
      });
    },
  }),
  held({
    id: "Popover.position.size-apply",
    says: "apply in middlewares.size is called with the room and the two elements, and the dropdown gets no largest size",
    about: "prop middlewares",
    fixture: opened({ middlewares: { size: { padding: { bottom: 12 }, apply: roomSeen } } }, small),
    assert: async (rendered) => {
      await shows(rendered);
      await soon(() => {
        const room = rooms.at(-1);
        expect(room?.elements.floating, "its dropdown").toBe(dropdownOf(rendered));
        expect(room?.elements.reference, "its target").toBe(rendered.root);
        expect(room?.placement, "its placement").toBe("bottom");
        expect(room?.availableHeight, "its height").toEqual(near(window.innerHeight - 12 - 348));
        expect(room?.availableWidth, "its width").toEqual(near(window.innerWidth));
      });
      expect(getComputedStyle(dropdownOf(rendered)).maxHeight).toBe("none");
    },
  }),
  overflowing("kept", "keeps", {}),
  overflowing("free", "with preventPositionChangeWhenVisible={false} also keeps", {
    preventPositionChangeWhenVisible: false,
    middlewares: { flip: { fallbackStrategy: "initialPlacement" }, size: tooTall },
  }),
  held({
    id: "Popover.position.kept-side",
    says: "an open one stays on the side it opened on, and the next opening chooses again",
    about: "prop preventPositionChangeWhenVisible",
    decision: "Q530",
    fixture: opened({ hideDetached: false }, nearTheBottom),
    assert: async (rendered) => {
      atTheBottom(rendered);
      await reopen(rendered);
      await isOn(rendered, "top");
      rendered.root.style.top = "10px";
      window.dispatchEvent(new Event("resize"));
      await atRest();
      await isOn(rendered, "top");
      await reopen(rendered);
      await isOn(rendered, "bottom");
    },
  }),
  held({
    id: "Popover.position.free-side",
    says: "with preventPositionChangeWhenVisible={false} an open one moves to the other side when its own loses its room",
    about: "prop preventPositionChangeWhenVisible",
    fixture: opened({ preventPositionChangeWhenVisible: false }),
    assert: async (rendered) => {
      await isOn(rendered, "bottom");
      atTheBottom(rendered);
      window.dispatchEvent(new Event("resize"));
      await isOn(rendered, "top");
    },
  }),
  held({
    id: "Popover.position.change",
    says: "an open one moves to the position it is given",
    about: "prop position",
    fixture: opened({}, small),
    assert: async (rendered) => {
      await isBeside(rendered, "bottom", "");
      rendered.update({ position: "right-start" });
      await isBeside(rendered, "right", "-start");
    },
  }),
  onChange(),
  held({
    id: "Popover.position.hide-detached",
    says: "the dropdown is hidden while its target is scrolled out of view, and hideDetached={false} keeps it",
    about: "prop hideDetached",
    fixture: unbuilt(
      "Box",
      {
        style: {
          position: "fixed",
          left: "150px",
          top: "100px",
          height: "100px",
          overflow: "auto",
        },
      },
      [
        unbuilt(
          "Popover",
          { opened: true, withinPortal: false, transitionProps: { duration: 0 } },
          [
            unbuilt("PopoverTarget", {}, [unbuilt("Box", { component: "button" }, "Open")]),
            unbuilt("PopoverDropdown", {}, "Content"),
          ],
        ),
        sized(100, 900),
      ],
    ),
    assert: async (rendered) => {
      await shows(rendered);
      rendered.root.scrollTop = 500;
      await shows(rendered, false);
      rendered.root.scrollTop = 0;
      await shows(rendered);
      rendered.update({ hideDetached: false }, 1);
      rendered.root.scrollTop = 500;
      await atRest();
      await shows(rendered);
    },
  }),
];

function onChange(): PopoverEntry {
  const seen: unknown[] = [];
  return held({
    id: "Popover.position.on-change",
    says: "onPositionChange is called with each new side it is on, and not while it stays on one",
    about: "prop onPositionChange",
    fixture: opened({ onPositionChange: (at: unknown) => seen.push(at) }, small),
    assert: async (rendered) => {
      await shows(rendered);
      seen.length = 0;
      rendered.update({ offset: 12 });
      await gapBelow(rendered, 12);
      expect(seen, "on the same side").toEqual([]);
      rendered.update({ position: "right" });
      await soon(() => expect(seen).toEqual(["right"]));
    },
  });
}

const arrow = (props: Props) => opened({ withArrow: true, ...props }, small);

const pointsAtTheMiddle = (rendered: Rendered) =>
  soon(() =>
    expect(centre(boxOf(arrowOf(rendered))), "the arrow's middle").toEqual(
      near(centre(boxOf(rendered.root))),
    ),
  );

const arrows: readonly PopoverEntry[] = [
  held({
    id: "Popover.arrow.toggle",
    says: "withArrow draws an arrow with role presentation, and there is none without it",
    about: "prop withArrow",
    fixture: opened(),
    assert: async (rendered) => {
      expect(rendered.all({ part: "arrow" }), "arrows").toHaveLength(0);
      rendered.update({ withArrow: true });
      await soon(() => expect(arrowOf(rendered).getAttribute("role")).toBe("presentation"));
    },
  }),
  held({
    id: "Popover.arrow.size",
    says: "the arrow is arrowSize wide and high, half of it out of the dropdown, and the gap grows by that half",
    about: "prop arrowSize",
    fixture: arrow({ arrowSize: 20 }),
    assert: async (rendered) => {
      const { width, height, top } = arrowOf(rendered).style;
      expect({ width, height, top }).toEqual({ width: "20px", height: "20px", top: "-10px" });
      await gapBelow(rendered, 18);
    },
  }),
  held({
    id: "Popover.arrow.side",
    says: 'on an aligned position arrowPosition="side" puts the arrow arrowOffset from the corner of the dropdown',
    about: "prop arrowOffset",
    fixture: arrow({ position: "bottom-start", arrowPosition: "side", arrowOffset: 12 }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(arrowOf(rendered).style.left).toBe("12px");
      rendered.update({ position: "right-end" });
      await soon(() => expect(arrowOf(rendered).style.bottom).toBe("12px"));
    },
  }),
  held({
    id: "Popover.arrow.clears-the-corner",
    says: "with no arrowOffset the arrow of an aligned position starts where the dropdown's round corner ends",
    about: "prop arrowOffset",
    fixture: arrow({ position: "bottom-start", arrowPosition: "side" }),
    assert: async (rendered) => {
      await shows(rendered);
      const corner = getComputedStyle(rendered.at({ part: "dropdown" })).borderTopLeftRadius;
      expect(arrowOf(rendered).style.left).toBe(corner);
    },
  }),
  held({
    id: "Popover.arrow.center",
    says: 'on an aligned position arrowPosition="center" points the arrow at the middle of the target',
    about: "prop arrowPosition",
    fixture: opened(
      { withArrow: true, position: "bottom-start", arrowPosition: "center" },
      { content: [sized(200)] },
    ),
    assert: async (rendered) => {
      await shows(rendered);
      await pointsAtTheMiddle(rendered);
    },
  }),
  held({
    id: "Popover.arrow.merge",
    says: 'on an aligned position arrowPosition="merge" makes the arrow a triangle on the corner, which loses its radius',
    about: "prop arrowPosition",
    decision: "Q530",
    fixture: arrow({ position: "bottom-start", arrowPosition: "merge", arrowSize: 10 }),
    assert: async (rendered) => {
      await shows(rendered);
      const { left, top, transform, clipPath } = arrowOf(rendered).style;
      expect({ left, top, transform }).toEqual({ left: "0px", top: "-10px", transform: "" });
      expect(clipPath, "a triangle").toMatch(/^polygon\([^,]+,[^,]+,[^,]+\)$/);
      const style = getComputedStyle(dropdownOf(rendered));
      expect(style.borderTopLeftRadius, "the corner").toBe("0px");
      expect(style.borderTopRightRadius, "another corner").not.toBe("0px");
    },
  }),
  held({
    id: "Popover.arrow.merge-centred",
    says: 'on a position with no alignment arrowPosition="merge" draws the arrow at the middle',
    about: "prop arrowPosition",
    fixture: arrow({ arrowPosition: "merge" }),
    assert: async (rendered) => {
      await shows(rendered);
      expect(arrowOf(rendered).style.transform).toBe("rotate(45deg)");
      await pointsAtTheMiddle(rendered);
    },
  }),
  held({
    id: "Popover.arrow.middle",
    says: "on a position with no alignment the arrow points at the middle of the target whatever arrowPosition is, also once the dropdown has slid",
    about: "prop arrowPosition",
    fixture: opened({ withArrow: true }, { at: { left: 20, top: 300 }, content: [sized(220)] }),
    assert: async (rendered) => {
      await shows(rendered);
      for (const arrowPosition of ["side", "center", "merge"]) {
        rendered.update({ arrowPosition });
        await pointsAtTheMiddle(rendered);
      }
    },
  }),
  held({
    id: "Popover.arrow.radius",
    says: "arrowRadius rounds the arrow's tip",
    about: "prop arrowRadius",
    fixture: arrow({ arrowRadius: 3 }),
    assert: async (rendered) => {
      await shows(rendered);
      const style = getComputedStyle(arrowOf(rendered));
      expect(style.borderTopLeftRadius, "the tip").toBe("3px");
      expect(style.borderBottomRightRadius, "the opposite corner").toBe("0px");
    },
  }),
];

export const popoverPlacement: readonly PopoverEntry[] = [...placed, ...arrows];
