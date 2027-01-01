import { expect } from "vite-plus/test";
import { computed, unbuilt } from "#/spec/fixtures.ts";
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
    "label",
    "thickness",
    "size",
    "roundCaps",
    "sections",
    "rootColor",
    "transitionDuration",
    "sectionGap",
    "segments",
    "startAngle",
    "withAria",
  ],
  parts: ["root", "svg", "curve", "label"],
  variables: ["--rp-size", "--rp-label-offset", "--rp-transition-duration", "--rp-start-angle"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type Entry = FunctionEntry<typeof reference>;

const documents = { "aria-label": "Documents", color: "rgb(1, 2, 3)", value: 40 };
const photos = { "aria-label": "Photos", color: "rgb(4, 5, 6)", value: 25 };

const ring = (props: Props = {}): Fixture =>
  unbuilt("RingProgress", {
    label: "65%",
    sections: [documents, photos],
    transitionDuration: 0,
    ...props,
  });

const label = { part: "label" } as const;
const svg = { part: "svg" } as const;

const curvesOf = ({ root }: Pick<Rendered, "root">) => [...root.querySelectorAll("circle")];

const coloursOf = (rendered: Pick<Rendered, "root">) =>
  curvesOf(rendered).map((curve) => computed(curve, "stroke"));

const covers = (curve: SVGCircleElement, percent: number) => {
  const { cx, cy, r } = curve;
  const angle = (percent / 100) * 2 * Math.PI;
  return curve.isPointInStroke(
    new DOMPoint(
      cx.baseVal.value + r.baseVal.value * Math.cos(angle),
      cy.baseVal.value + r.baseVal.value * Math.sin(angle),
    ),
  );
};

const barsIn = ({ root }: Pick<Rendered, "root">) =>
  [root, ...root.querySelectorAll('[role="progressbar"]')]
    .filter((element) => element.getAttribute("role") === "progressbar")
    .map((element) =>
      ["aria-label", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map(
        (name) => element.getAttribute(name),
      ),
    );

const entries: readonly Entry[] = [
  {
    id: "RingProgress.sections.drawn",
    says: "each section covers its share after the one before it, and the track covers the rest",
    about: "prop sections",
    fixture: ring(),
    assert: (rendered) => {
      const [track, first, second] = curvesOf(rendered);
      const at = [2, 38, 42, 63, 67, 98];
      const covered = (curve: SVGCircleElement) => at.filter((percent) => covers(curve, percent));
      expect(covered(first), "the first").toEqual([2, 38]);
      expect(covered(second), "the second").toEqual([42, 63]);
      expect(covered(track), "the track").toEqual([67, 98]);
      expect(coloursOf(rendered).slice(1), "their colours").toEqual([
        documents.color,
        photos.color,
      ]);
    },
    status: "holds",
  },
  {
    id: "RingProgress.sections.kept",
    says: "a section whose value changes keeps its element, so that it moves there",
    about: "prop sections",
    fixture: ring(),
    assert: (rendered) => {
      const before = curvesOf(rendered);
      rendered.update({ sections: [{ ...documents, value: 80 }, photos] });
      expect(curvesOf(rendered), "the same elements").toEqual(before);
      expect(covers(before[1], 78), "at the new share").toBe(true);
      const named = (name: string) =>
        curvesOf(rendered).find((curve) => curve.getAttribute("aria-label") === name);
      const music = { "aria-label": "Music", color: "rgb(7, 8, 9)", value: 0 };
      rendered.update({ sections: [music, documents, photos] });
      const added = named("Music");
      expect(named("Photos"), "after one that came before it").toBeDefined();
      rendered.update({ sections: [{ ...music, value: 5 }, documents, photos] });
      expect(named("Music"), "one that grows from nothing").toBe(added);
      rendered.update({ sections: [{ ...music, value: 5 }, documents] });
      expect(named("Music"), "after another went").toBe(added);
    },
    status: "holds",
  },
  {
    id: "RingProgress.sections.own-attributes",
    says: "a section puts its attributes and handlers on its curve",
    about: "prop sections",
    fixture: ring({
      sections: [
        {
          ...documents,
          "aria-valuetext": "4 GB",
          "data-kind": "documents",
          onClick: ({ currentTarget }: MouseEvent) =>
            currentTarget instanceof Element && currentTarget.setAttribute("data-pressed", ""),
        },
      ],
    }),
    assert: (rendered) => {
      const [, curve] = curvesOf(rendered);
      curve.dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(curve.getAttribute("data-kind"), "an attribute").toBe("documents");
      expect(curve.getAttribute("aria-valuetext"), "one in place of the ring's").toBe("4 GB");
      expect(curve.hasAttribute("data-pressed"), "a handler").toBe(true);
    },
    status: "holds",
  },
  {
    id: "RingProgress.withAria.sections",
    says: "each section is a progressbar that reads its value, and with withAria={false} none is",
    about: "prop withAria",
    fixture: ring({ sections: [documents, { ...photos, value: 120 }] }),
    assert: (rendered) => {
      expect(barsIn(rendered)).toEqual([
        ["Documents", "0", "100", "40", "40%"],
        ["Photos", "0", "100", "100", "100%"],
      ]);
      rendered.update({ withAria: false });
      expect(barsIn(rendered), "withAria={false}").toEqual([]);
      rendered.update({ sections: [{ ...documents, role: "img" }] });
      const [, picture] = curvesOf(rendered);
      expect(picture.getAttribute("aria-label"), "the name of a role of its own").toBe("Documents");
    },
    status: "holds",
  },
  {
    id: "RingProgress.segments.filled",
    says: "segments cuts the ring, a section fills those whose middle it reaches, and the root alone reads the sum",
    about: "prop segments",
    fixture: ring({ "aria-label": "Storage", segments: 4 }),
    assert: (rendered) => {
      const colours = coloursOf(rendered);
      const count = (colour: string) => colours.filter((each) => each === colour).length;
      expect(colours, "the segments").toHaveLength(4);
      expect(count(documents.color), "the first section").toBe(2);
      expect(count(photos.color), "the second").toBe(1);
      expect(barsIn(rendered)).toEqual([["Storage", "0", "100", "65", "65%"]]);
      const named = curvesOf(rendered).filter((curve) => curve.hasAttribute("aria-label"));
      expect(named, "the segments with a name").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "RingProgress.segments.round-dots",
    says: "segments that the gap and the round ends leave no length are drawn as dots",
    about: "prop segments",
    fixture: ring({ roundCaps: true, sectionGap: 16, segments: 20 }),
    assert: (rendered) => {
      const drawn = curvesOf(rendered).map((curve) =>
        ["stroke-dasharray", "stroke-linecap", "stroke-opacity"].map((name) =>
          computed(curve, name),
        ),
      );
      expect(new Set(drawn.map(([dash]) => Number.parseFloat(dash))), "no length").toEqual(
        new Set([0]),
      );
      expect(
        drawn.every(([, cap, opacity]) => cap === "round" && opacity === "1"),
        "dots",
      ).toBe(true);
      rendered.update({ segments: undefined, sections: [{ ...documents, value: 0 }] });
      expect(computed(curvesOf(rendered)[1], "stroke-opacity"), "a section of 0").toBe("0");
    },
    status: "holds",
  },
  {
    id: "RingProgress.segments.whole-arcs",
    says: "no segment is told to start before the ring, because a browser can then leave a notch in it",
    about: "prop segments",
    fixture: ring({ sectionGap: 4, segments: 20 }),
    assert: (rendered) => {
      const starts = curvesOf(rendered).map((curve) =>
        Number.parseFloat(computed(curve, "stroke-dashoffset")),
      );
      expect(starts, "one start for each segment").toHaveLength(20);
      expect(Math.min(...starts), "the lowest start").toBeGreaterThanOrEqual(0);
    },
    status: "holds",
  },
  {
    id: "RingProgress.thickness.at-most-a-quarter",
    says: "the line is no wider than a quarter of the size, and the label stands two lines from each side",
    about: "prop thickness",
    fixture: ring({ size: 100, thickness: 50 }),
    assert: (rendered) => {
      expect(computed(curvesOf(rendered)[0], "stroke-width"), "the line").toBe("25px");
      expect(computed(rendered.at(label), "left"), "the label").toBe("50px");
      rendered.update({ thickness: 10 });
      expect(computed(curvesOf(rendered)[0], "stroke-width"), "a narrower line").toBe("10px");
      expect(computed(rendered.at(label), "left"), "its label").toBe("20px");
    },
    status: "holds",
  },
  {
    id: "RingProgress.roundCaps.ends",
    says: "roundCaps rounds the ends of what is filled and not those of the track",
    about: "prop roundCaps",
    fixture: ring({ roundCaps: true }),
    assert: (rendered) => {
      const caps = () => curvesOf(rendered).map((curve) => computed(curve, "stroke-linecap"));
      expect(caps(), "on").toEqual(["butt", "round", "round"]);
      rendered.update({ roundCaps: false });
      expect(caps(), "off").toEqual(["butt", "butt", "butt"]);
    },
    status: "holds",
  },
  {
    id: "RingProgress.startAngle.turn",
    says: "the first section starts at the top unless startAngle gives another angle",
    about: "prop startAngle",
    fixture: ring(),
    assert: ({ at, update }) => {
      const angle = () => {
        const { a, b } = new DOMMatrix(computed(at(svg), "transform"));
        return Math.round((Math.atan2(b, a) * 180) / Math.PI);
      };
      expect(angle(), "the top").toBe(-90);
      update({ startAngle: 90 });
      expect(angle(), "the bottom").toBe(90);
    },
    status: "holds",
  },
  {
    id: "RingProgress.rootColor.track",
    says: "rootColor paints what is not filled",
    about: "prop rootColor",
    fixture: ring({ rootColor: "rgb(7, 8, 9)" }),
    assert: (rendered) => {
      expect(coloursOf(rendered)[0]).toBe("rgb(7, 8, 9)");
    },
    status: "holds",
  },
  {
    id: "RingProgress.tooltip.beside-the-pointer",
    says: "a section's tooltip shows while the pointer is over it",
    about: "prop sections",
    fixture: ring({ sections: [{ ...documents, tooltip: "4 GB of documents" }, photos] }),
    assert: async (rendered) => {
      const shown = () =>
        [...document.querySelectorAll('[class*="TooltipFloating-root"]')].filter((tooltip) =>
          tooltip.matches(":popover-open"),
        ).length;
      const [, curve] = curvesOf(rendered);
      const point = { bubbles: true, clientX: 10, clientY: 10 };
      curve.dispatchEvent(new MouseEvent("mouseover", point));
      curve.parentElement?.dispatchEvent(new MouseEvent("mouseenter", point));
      await expect.poll(shown, { message: "over it" }).toBe(1);
      curve.parentElement?.dispatchEvent(new MouseEvent("mouseleave", point));
      await expect.poll(shown, { message: "away" }).toBe(0);
    },
    status: "holds",
  },
  {
    id: "RingProgress.label.shown",
    says: "label stands in the middle of the ring, and nothing does without one",
    about: "prop label",
    fixture: ring(),
    assert: ({ at, parts, root, update }) => {
      const [whole, middle] = [root, at(label)].map((each) => each.getBoundingClientRect());
      expect((middle.top + middle.bottom) / 2, "in the middle").toBeCloseTo(
        (whole.top + whole.bottom) / 2,
        0,
      );
      update({ label: undefined });
      expect(parts(), "without one").not.toContain("label");
    },
    status: "holds",
  },
  {
    id: "RingProgress.size.pixels",
    says: "size is the width and the height, 120 pixels unless given",
    about: "prop size",
    fixture: ring(),
    assert: ({ root, update }) => {
      const box = () => [computed(root, "width"), computed(root, "height")];
      expect(box(), "unless given").toEqual(["120px", "120px"]);
      update({ size: 80 });
      expect(box(), "80").toEqual(["80px", "80px"]);
    },
    status: "holds",
  },
  {
    id: "RingProgress.transition-duration.time",
    says: "transitionDuration is the milliseconds a change takes",
    about: "prop transitionDuration",
    fixture: ring({ transitionDuration: 450 }),
    assert: (rendered) => {
      expect(computed(curvesOf(rendered)[0], "transition-duration")).toBe("0.45s");
    },
    status: "holds",
  },
  {
    id: "RingProgress.section-gap.degrees",
    says: "sectionGap leaves that many degrees empty after each section",
    about: "prop sectionGap",
    fixture: ring({ sectionGap: 36 }),
    assert: (rendered) => {
      const [track, first, second] = curvesOf(rendered);
      expect(
        [28, 32].map((percent) => covers(first, percent)),
        "the first",
      ).toEqual([true, false]);
      const inTheGap = [track, first, second].filter((curve) => covers(curve, 35));
      expect(inTheGap, "the gap").toEqual([]);
      expect(covers(second, 42), "the next section stays where it was").toBe(true);
    },
    status: "holds",
  },
  {
    id: "RingProgress.variable.rp-size",
    says: "--rp-size is the width and the height",
    about: "variable --rp-size",
    fixture: ring({ style: { "--rp-size": "99px" } }),
    assert: ({ root }) => {
      expect(computed(root, "width")).toBe("99px");
    },
    status: "holds",
  },
  {
    id: "RingProgress.variable.rp-label-offset",
    says: "--rp-label-offset is the space on both sides of the label",
    about: "variable --rp-label-offset",
    fixture: ring({ style: { "--rp-label-offset": "33px" } }),
    assert: ({ at }) => {
      expect(computed(at(label), "left")).toBe("33px");
    },
    status: "holds",
  },
  {
    id: "RingProgress.variable.rp-transition-duration",
    says: "--rp-transition-duration is the time that a change takes",
    about: "variable --rp-transition-duration",
    fixture: ring({ style: { "--rp-transition-duration": "2s" } }),
    assert: (rendered) => {
      expect(computed(curvesOf(rendered)[0], "transition-duration")).toBe("2s");
    },
    status: "holds",
  },
  {
    id: "RingProgress.variable.rp-start-angle",
    says: "--rp-start-angle is where the first section starts",
    about: "variable --rp-start-angle",
    fixture: ring({ style: { "--rp-start-angle": "0deg" } }),
    assert: ({ at }) => {
      expect(new DOMMatrix(computed(at(svg), "transform")).isIdentity).toBe(true);
    },
    status: "holds",
  },
];

export const ringProgressSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...entries,
    ...sharedSuite({
      component: "RingProgress",
      reference,
      fixture: (props) => ring(props),
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
  ],
};
