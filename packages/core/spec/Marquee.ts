import { expect } from "vite-plus/test";
import { atRest, computed, unbuilt } from "#/spec/fixtures.ts";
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
    "reverse",
    "pauseOnHover",
    "playing",
    "orientation",
    "repeat",
    "duration",
    "gap",
    "fadeEdges",
    "fadeEdgeColor",
    "fadeEdgeSize",
  ],
  parts: ["root", "content", "group"],
  variables: [
    "--marquee-duration",
    "--marquee-gap",
    "--marquee-repeat",
    "--marquee-fade-color",
    "--marquee-fade-size",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const content = { part: "content" } as const;
const group = { part: "group" } as const;

const marquee = (props: Props = {}): Fixture =>
  unbuilt("Marquee", { w: 200, gap: 10, ...props }, [unbuilt("Box", { w: 90, h: 20 }, "Tea")]);

const goes = ({ at }: Pick<Rendered, "at">) => {
  const style = getComputedStyle(at(content));
  return { direction: style.animationDirection, state: style.animationPlayState };
};

const movedBy = ({ at }: Pick<Rendered, "at">) => {
  const [animation] = at(content).getAnimations();
  if (animation === undefined) throw new Error("the content does not move");
  animation.pause();
  const lengthOfARound = Number(animation.effect?.getTiming().duration);
  animation.currentTime = lengthOfARound - 0.001;
  const { m41, m42 } = new DOMMatrix(getComputedStyle(at(content)).transform);
  return [Math.round(m41), Math.round(m42)];
};

const entries: readonly Entry[] = [
  {
    id: "Marquee.copies.hidden",
    says: "the children are drawn four times, and only the first is read out",
    about: "prop repeat",
    fixture: marquee(),
    assert: async ({ all, axe }) => {
      expect(
        all(group).map((copy) => copy.getAttribute("aria-hidden")),
        "aria-hidden",
      ).toEqual([null, "true", "true", "true"]);
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.fill",
    says: "more copies are drawn where four do not fill the width, and they go when it shrinks",
    about: "prop repeat",
    fixture: marquee({ w: 390 }),
    assert: async ({ all, update }) => {
      await expect.poll(() => all(group).length, { message: "390 pixels wide" }).toBe(5);
      update({ w: 200 });
      await expect.poll(() => all(group).length, { message: "200 pixels wide" }).toBe(4);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.sized-by-content",
    says: "a marquee as wide as its content draws no more copies than asked",
    about: "prop repeat",
    fixture: marquee({ w: "max-content" }),
    assert: async ({ all }) => {
      await atRest();
      expect(all(group)).toHaveLength(4);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.limited",
    says: "a marquee that only a limit holds is filled too",
    about: "prop repeat",
    fixture: marquee({ w: undefined, orientation: "vertical", mah: 100 }),
    assert: async ({ all }) => {
      await expect.poll(() => all(group).length).toBe(5);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.in-a-row",
    says: "a marquee that is an item of a row is filled where its copies are longer than the row",
    about: "prop repeat",
    fixture: marquee({ w: undefined }),
    assert: async ({ all, root }) => {
      const parent = root.parentElement;
      if (parent === null) throw new Error("the marquee stands nowhere");
      parent.style.cssText = "display: flex; width: 389.5px";
      await expect.poll(() => all(group).length).toBe(5);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.part-of-a-pixel",
    says: "a marquee as wide as its content draws no more copies than asked, also where its width ends in part of a pixel",
    about: "prop repeat",
    fixture: unbuilt("Marquee", { w: "max-content", gap: 10 }, [
      unbuilt("Box", { w: "90.05px", h: 20 }, "Tea"),
    ]),
    assert: async ({ all }) => {
      await atRest();
      expect(all(group)).toHaveLength(4);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.follow-gap",
    says: "a smaller gap draws the copies that it then needs",
    about: "prop gap",
    fixture: marquee({ gap: 100, w: 390 }),
    assert: async ({ all, update }) => {
      await expect.poll(() => all(group).length).toBe(4);
      update({ gap: 0 });
      await expect.poll(() => all(group).length).toBe(6);
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.scaled",
    says: "a transform around it does not change how many copies are drawn",
    about: "prop repeat",
    fixture: marquee({ w: 390, style: { transform: "scale(0)" } }),
    assert: async ({ all }) => {
      await expect.poll(() => all(group).length).toBe(5);
    },
    status: "holds",
  },
  {
    id: "Marquee.motion.long-text",
    says: "a text that is wider than the marquee moves by its whole length",
    about: "every part",
    fixture: unbuilt("Marquee", { gap: 10, w: 200 }, "Free shipping on all orders this week"),
    assert: (rendered) => {
      const [first] = rendered.all(group);
      const length = Number.parseFloat(computed(first ?? rendered.root, "width"));
      expect(movedBy(rendered)).toEqual([-Math.round(length + 10), 0]);
    },
    status: "holds",
  },
  {
    id: "Marquee.repeat.least",
    says: "repeat sets the fewest copies, a whole number of at least 1",
    about: "prop repeat",
    fixture: marquee({ repeat: 6 }),
    assert: async ({ all, update }) => {
      await expect.poll(() => all(group).length).toBe(6);
      update({ repeat: 0, w: 50 });
      await expect.poll(() => all(group).length, { message: "0" }).toBe(2);
      update({ repeat: Number.NaN });
      await expect.poll(() => all(group).length, { message: "not a number" }).toBe(4);
    },
    status: "holds",
  },
  {
    id: "Marquee.repeat.context",
    says: "the functions of classes, styles and vars are told how many copies are drawn",
    about: "every part",
    fixture: marquee({
      styles: (_theme: unknown, _props: unknown, { copiesCount }: { copiesCount: number }) => ({
        root: { "--copies": copiesCount },
      }),
    }),
    assert: async ({ all, root, update }) => {
      const told = () => Number(root.style.getPropertyValue("--copies"));
      await expect.poll(told).toBe(4);
      update({ repeat: 7 });
      await expect.poll(told, { message: "after a change" }).toBe(7);
      expect(all(group), "the drawn copies").toHaveLength(told());
    },
    status: "holds",
  },
  {
    id: "Marquee.copies.tab-order",
    says: "what takes the focus in a copy is left out of the tab order",
    about: "every part",
    fixture: unbuilt("Marquee", { repeat: 2, w: 50 }, [unbuilt("Button", {}, "Order")]),
    assert: async ({ all }) => {
      const stops = () => all(group).map((copy) => copy.querySelector("button")?.tabIndex);
      await expect.poll(stops).toEqual([0, -1]);
    },
    status: "holds",
  },
  {
    id: "Marquee.motion.one-round",
    says: "a round moves it by one copy and its gap, so the next one begins where it ended",
    about: "prop orientation",
    fixture: marquee(),
    assert: async (rendered) => {
      expect(movedBy(rendered), "to the left").toEqual([-100, 0]);
      rendered.update({ dir: "rtl" });
      expect(movedBy(rendered), "right to left").toEqual([100, 0]);
      rendered.update({ dir: "ltr", orientation: "vertical", h: 60 });
      expect(movedBy(rendered), "vertical").toEqual([0, -30]);
    },
    status: "holds",
  },
  {
    id: "Marquee.motion.controls",
    says: "playing={false} stops it, and reverse turns it round",
    about: "prop playing",
    fixture: marquee(),
    assert: ({ at, update }) => {
      expect(goes({ at }), "at first").toEqual({ direction: "normal", state: "running" });
      update({ playing: false });
      expect(goes({ at }).state, "playing={false}").toBe("paused");
      update({ playing: true, reverse: true });
      expect(goes({ at }), "reverse").toEqual({ direction: "reverse", state: "running" });
    },
    status: "holds",
  },
  {
    id: "Marquee.pause-on-hover.focus",
    says: "pauseOnHover stops it while the focus is in it, and without it the focus does not",
    about: "prop pauseOnHover",
    fixture: unbuilt("Marquee", { pauseOnHover: true }, [unbuilt("Button", {}, "Order")]),
    assert: ({ at, root, update }) => {
      const button = root.querySelector("button");
      button?.focus();
      expect(goes({ at }).state, "with the focus in it").toBe("paused");
      button?.blur();
      expect(goes({ at }).state, "without").toBe("running");
      update({ pauseOnHover: false });
      button?.focus();
      expect(goes({ at }).state, "pauseOnHover={false}").toBe("running");
    },
    status: "holds",
  },
  {
    id: "Marquee.reduced-motion.scrolls",
    says: "with reduced motion the children are drawn once, without the fades, and the user scrolls to the ones past the edge",
    about: "part root",
    media: { reducedMotion: true },
    fixture: unbuilt("Marquee", { w: 200 }, [unbuilt("Box", { w: 500, h: 20 }, "Tea")]),
    assert: async ({ all, root }) => {
      const drawn = all(group).filter((copy) => copy.getBoundingClientRect().width > 0);
      expect(drawn.length, "the copies drawn").toBe(1);
      expect(getComputedStyle(root, "::after").content, "the fade").toBe("none");
      root.scrollLeft = 1000;
      await expect.poll(() => root.scrollLeft, { message: "the end" }).toBe(300);
      expect(getComputedStyle(root).overflowX, "by the user too").toBe("auto");
    },
    status: "holds",
  },
  {
    id: "Marquee.fade-edges.colour-and-size",
    says: "the edges fade to the colour and by the length given, and not at all with fadeEdges={false}",
    about: "prop fadeEdges",
    fixture: marquee({ fadeEdgeColor: "rgb(1, 2, 3)", fadeEdgeSize: 30 }),
    assert: ({ root, update }) => {
      const edge = () => getComputedStyle(root, "::before");
      expect(edge().width, "the length").toBe("30px");
      expect(edge().backgroundImage, "the colour").toContain("rgb(1, 2, 3)");
      update({ fadeEdges: false });
      expect(edge().content, "fadeEdges={false}").toBe("none");
    },
    status: "holds",
  },
  {
    id: "Marquee.gap.between",
    says: "the gap stands between the children and between the copies",
    about: "prop gap",
    fixture: marquee({ gap: "md" }),
    assert: ({ at }) => {
      expect(computed(at(content), "column-gap"), "the copies").toBe("16px");
      expect(computed(at(group), "column-gap"), "the children").toBe("16px");
    },
    status: "holds",
  },
  {
    id: "Marquee.duration.round",
    says: "duration is the milliseconds of one round, 100 seconds unless given",
    about: "prop duration",
    fixture: marquee(),
    assert: ({ at, update }) => {
      expect(computed(at(content), "animation-duration"), "unless given").toBe("100s");
      update({ duration: 2500 });
      expect(computed(at(content), "animation-duration"), "2500").toBe("2.5s");
    },
    status: "holds",
  },
  {
    id: "Marquee.reverse.data",
    says: "reverse marks the root, which the look reads",
    about: "prop reverse",
    fixture: marquee({ reverse: true }),
    assert: ({ at, root }) => {
      expect(root.hasAttribute("data-reverse")).toBe(true);
      expect(goes({ at }).direction).toBe("reverse");
    },
    status: "holds",
  },
  {
    id: "Marquee.fade-edges.colour",
    says: "fadeEdgeColor is the colour that both edges fade to",
    about: "prop fadeEdgeColor",
    fixture: marquee({ fadeEdgeColor: "rgb(1, 2, 3)" }),
    assert: ({ root }) => {
      for (const edge of ["::before", "::after"]) {
        expect(getComputedStyle(root, edge).backgroundImage, edge).toContain("rgb(1, 2, 3)");
      }
    },
    status: "holds",
  },
  {
    id: "Marquee.fade-edges.size",
    says: "fadeEdgeSize is the length of both fades",
    about: "prop fadeEdgeSize",
    fixture: marquee({ fadeEdgeSize: 24 }),
    assert: ({ root }) => {
      for (const edge of ["::before", "::after"]) {
        expect(getComputedStyle(root, edge).width, edge).toBe("24px");
      }
    },
    status: "holds",
  },
  {
    id: "Marquee.variable.marquee-duration",
    says: "--marquee-duration is the time of one round",
    about: "variable --marquee-duration",
    fixture: marquee({ gap: undefined, style: { "--marquee-duration": "3s" } }),
    assert: ({ at }) => {
      expect(computed(at(content), "animation-duration")).toBe("3s");
    },
    status: "holds",
  },
  {
    id: "Marquee.variable.marquee-gap",
    says: "--marquee-gap is the space between the children",
    about: "variable --marquee-gap",
    fixture: marquee({ gap: undefined, style: { "--marquee-gap": "14px" } }),
    assert: ({ at }) => {
      expect(computed(at(group), "column-gap")).toBe("14px");
    },
    status: "holds",
  },
  {
    id: "Marquee.variable.marquee-repeat",
    says: "--marquee-repeat is how many copies there are",
    about: "variable --marquee-repeat",
    fixture: marquee({ repeat: 5 }),
    assert: async ({ root }) => {
      await expect.poll(() => computed(root, "--marquee-repeat")).toBe("5");
    },
    status: "holds",
  },
  {
    id: "Marquee.variable.marquee-fade-color",
    says: "--marquee-fade-color is the colour that the edges fade to",
    about: "variable --marquee-fade-color",
    fixture: marquee({ style: { "--marquee-fade-color": "rgb(1, 2, 3)" } }),
    assert: ({ root }) => {
      expect(getComputedStyle(root, "::before").backgroundImage).toContain("rgb(1, 2, 3)");
    },
    status: "holds",
  },
  {
    id: "Marquee.variable.marquee-fade-size",
    says: "--marquee-fade-size is the length of each fade",
    about: "variable --marquee-fade-size",
    fixture: marquee({ style: { "--marquee-fade-size": "17px" } }),
    assert: ({ root }) => {
      expect(getComputedStyle(root, "::before").width).toBe("17px");
    },
    status: "holds",
  },
];

export const marqueeSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Marquee",
      reference,
      fixture: (props) => marquee(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...entries,
  ],
};
