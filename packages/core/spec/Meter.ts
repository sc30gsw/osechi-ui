import { expect } from "vite-plus/test";
import { backgroundOf, computed, pixelsInRem, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Address, FunctionSpec, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "value",
    "min",
    "max",
    "low",
    "high",
    "optimum",
    "label",
    "withValue",
    "format",
    "size",
    "radius",
    "color",
    "transitionDuration",
  ],
  parts: ["root", "label", "value", "track", "bar"],
  variables: ["--meter-radius", "--meter-share", "--meter-size", "--meter-transition-duration"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const still = { transitionDuration: 0 };

const bare = (props: Props = {}) =>
  unbuilt("Meter", { value: 40, "aria-label": "Disk", ...still, ...props });

const meter = (props: Props = {}) =>
  unbuilt("Meter", { value: 40, label: "Disk", withValue: true, ...still, ...props });

function partOf({ container, classOf }: Rendered, part: Address["part"]): HTMLElement {
  const found = container.querySelector<HTMLElement>(`.${classOf({ part })}`);
  if (found === null) throw new Error(`The Meter draws no ${part}.`);
  return found;
}

function filledShare(rendered: Rendered): number {
  const width = (part: string) => partOf(rendered, part).getBoundingClientRect().width;
  return Math.round((width("bar") / width("track")) * 100);
}

const read = (root: HTMLElement) =>
  ["valuemin", "valuemax", "valuenow", "valuetext"].map((name) =>
    root.getAttribute(`aria-${name}`),
  );

const { salmon } = testColours;

export const meterSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Meter",
      reference,
      fixture: meter,
      statuses: { ...layoutStatuses, "static classes": "holds" },
    }),
    ...rootPromises<typeof reference>("Meter", meter),
    {
      id: "Meter.value.share",
      says: "value fills its share of the track from 0 to 100, and a screen reader reads a meter with that share",
      about: "prop value",
      fixture: bare(),
      assert: (rendered) => {
        const { root, update } = rendered;
        expect(root.getAttribute("role"), "role").toBe("meter");
        expect(filledShare(rendered), "40").toBe(40);
        expect(read(root), "what is read at 40").toEqual(["0", "100", "40", "40%"]);
        update({ value: 66.6 });
        expect(read(root), "what is read at 66.6").toEqual(["0", "100", "66.6", "67%"]);
      },
      status: "holds",
    },
    {
      id: "Meter.value.outside",
      says: "an amount past an end of the range fills the track as that end does",
      about: "prop value",
      fixture: bare({ value: 140 }),
      assert: (rendered) => {
        expect(filledShare(rendered), "140").toBe(100);
        expect(read(rendered.root)[2], "amount read").toBe("100");
        rendered.update({ value: -10 });
        expect(filledShare(rendered), "-10").toBe(0);
      },
      status: "holds",
    },
    {
      id: "Meter.min.start",
      says: "min is where the track starts, and from 20 to 40, 25 is a quarter",
      about: "prop min",
      fixture: bare({ value: 25, min: 20, max: 40 }),
      assert: (rendered) => {
        expect(filledShare(rendered), "share").toBe(25);
        expect(read(rendered.root), "what is read").toEqual(["20", "40", "25", "25%"]);
        rendered.update({ min: 10 });
        expect(filledShare(rendered), "share from 10").toBe(50);
      },
      status: "holds",
    },
    {
      id: "Meter.max.end",
      says: "max is where the track ends, and of 20, 5 is a quarter",
      about: "prop max",
      fixture: bare({ value: 5, max: 20 }),
      assert: (rendered) => {
        expect(filledShare(rendered), "share").toBe(25);
        expect(rendered.root.getAttribute("aria-valuemax"), "what is read").toBe("20");
        rendered.update({ max: 10 });
        expect(filledShare(rendered), "share with a nearer end").toBe(50);
      },
      status: "holds",
    },
    {
      id: "Meter.value.no-number",
      says: "a value that is no finite number, as of an app that divides by 0, is shown and read as min",
      about: "variable --meter-share",
      fixture: meter({ value: Number.NaN, low: 50, high: 80, optimum: 0 }),
      assert: (rendered) => {
        const expectTheStart = (given: string) => {
          expect(computed(rendered.root, "--meter-share"), given).toBe("0%");
          expect(read(rendered.root), given).toEqual(["0", "100", "0", "0%"]);
          expect(rendered.root.getAttribute("data-tone"), given).toBe("good");
        };
        expectTheStart("0 / 0");
        rendered.update({ value: Number.POSITIVE_INFINITY });
        expectTheStart("1 / 0");
        rendered.update({ format: (value: number) => `${value} of 20 GB` });
        expect(read(rendered.root)[3], "what format is given").toBe("0 of 20 GB");
      },
      status: "holds",
    },
    {
      id: "Meter.label.empty-aria-label",
      says: "an empty aria-label leaves the name to the label, and one with text takes its place",
      about: "prop label",
      fixture: meter({ "aria-label": "" }),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("aria-labelledby"), "empty").toBe(true);
        update({ "aria-label": "Disk of the server" });
        expect(root.hasAttribute("aria-labelledby"), "with text").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Meter.fill.right-to-left",
      says: "in a page written right to left the track fills from the right",
      about: "part bar",
      fixture: { ...bare(), pageDir: "rtl" },
      assert: (rendered) => {
        const right = (part: string) => partOf(rendered, part).getBoundingClientRect().right;
        expect(right("bar"), "right end of the fill").toBe(right("track"));
      },
      status: "holds",
    },
    {
      id: "Meter.label.name",
      says: "label stands above the track and names the meter",
      about: "prop label",
      fixture: meter(),
      assert: (rendered) => {
        const { root, container } = rendered;
        const label = partOf(rendered, "label");
        expect(label.textContent, "text").toBe("Disk");
        expect(label.getBoundingClientRect().bottom, "bottom of the label").toBeLessThan(
          partOf(rendered, "track").getBoundingClientRect().top,
        );
        const id = root.getAttribute("aria-labelledby");
        expect(id === null ? null : container.querySelector(`#${CSS.escape(id)}`), "name").toBe(
          label,
        );
      },
      status: "holds",
    },
    {
      id: "Meter.label.none",
      says: "without a label none is drawn, and aria-label or aria-labelledby names the meter",
      about: "prop label",
      fixture: bare(),
      assert: ({ root, container, classOf, update }) => {
        expect(container.querySelector(`.${classOf({ part: "label" })}`), "label").toBeNull();
        expect(root.getAttribute("aria-label"), "aria-label").toBe("Disk");
        expect(root.hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
        update({ "aria-labelledby": "spec-name" });
        expect(root.getAttribute("aria-labelledby"), "the given one").toBe("spec-name");
      },
      status: "holds",
    },
    {
      id: "Meter.with-value.text",
      says: "withValue writes the amount at the end of the line, which a screen reader reads once",
      about: "prop withValue",
      fixture: meter(),
      assert: (rendered) => {
        const { container, classOf, update } = rendered;
        const value = partOf(rendered, "value");
        expect(value.textContent, "text").toBe("40%");
        expect(value.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        expect(Math.round(value.getBoundingClientRect().right), "right end").toBe(
          Math.round(partOf(rendered, "track").getBoundingClientRect().right),
        );
        update({ withValue: false });
        expect(container.querySelector(`.${classOf({ part: "value" })}`), "off").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Meter.format.text",
      says: "format writes the amount that is shown and read, from the value as given",
      about: "prop format",
      fixture: meter({ value: 12, max: 20, format: (value: number) => `${value} of 20 GB` }),
      assert: (rendered) => {
        expect(partOf(rendered, "value").textContent, "shown").toBe("12 of 20 GB");
        expect(read(rendered.root)[3], "read").toBe("12 of 20 GB");
        rendered.update({ "aria-valuetext": "12 of 20 gigabytes" });
        expect(partOf(rendered, "value").textContent, "shown then").toBe("12 of 20 GB");
        expect(read(rendered.root)[3], "read then").toBe("12 of 20 gigabytes");
      },
      status: "holds",
    },
    ...(
      [
        ["low", "the part up to low is good where less is better", 50, 51],
        ["high", "the part past high is poor where less is better", 81, 80],
      ] as const
    ).map(
      ([prop, says, inside, outside]) =>
        ({
          id: `Meter.tone.${prop}`,
          says: `${says}, and the fill changes its colour there`,
          about: `prop ${prop}`,
          fixture: bare({ value: inside, low: 50, high: 80, optimum: 0 }),
          assert: (rendered: Rendered) => {
            const colour = () => backgroundOf(partOf(rendered, "bar"));
            const tone = () => rendered.root.getAttribute("data-tone");
            const before = [tone(), colour()];
            expect(before[0], "tone").toBe(prop === "low" ? "good" : "poor");
            rendered.update({ value: outside });
            expect(tone(), "tone on the other side").toBe("fair");
            expect(colour(), "colour on the other side").not.toBe(before[1]);
          },
          status: "holds",
        }) as const,
    ),
    {
      id: "Meter.tone.optimum",
      says: "optimum tells which end is good: the same full meter is poor for a disk and good for a battery",
      about: "prop optimum",
      fixture: bare({ value: 95, low: 20, high: 80, optimum: 0 }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-tone"), "a disk").toBe("poor");
        update({ optimum: 100 });
        expect(root.getAttribute("data-tone"), "a battery").toBe("good");
        update({ optimum: undefined });
        expect(root.getAttribute("data-tone"), "the middle is best").toBe("fair");
        update({ low: undefined, high: undefined });
        expect(root.hasAttribute("data-tone"), "without low and high").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Meter.color.given",
      says: "color fills the track in place of the colour that low and high lead to",
      about: "prop color",
      fixture: bare({ value: 95, low: 20, high: 80, color: salmon }),
      assert: (rendered) => {
        expect(backgroundOf(partOf(rendered, "bar")), "colour").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Meter.size.lengths",
      says: "size is the height of the track: a key of the scale, or a number of pixels",
      about: "prop size",
      fixture: bare(),
      assert: (rendered) => {
        const height = () => partOf(rendered, "track").getBoundingClientRect().height;
        const heights = ["xs", "sm", "md", "lg", "xl"].map((size) => {
          rendered.update({ size });
          return height();
        });
        expect(heights, "heights").toEqual([3, 4, 8, 12, 16]);
        rendered.update({ size: 30 });
        expect(height(), "30").toBe(30);
      },
      status: "holds",
    },
    {
      id: "Meter.radius.corners",
      says: "radius rounds the corners of the track and of its fill",
      about: "prop radius",
      fixture: bare({ radius: 3 }),
      assert: (rendered) => {
        for (const part of ["track", "bar"]) {
          expect(computed(partOf(rendered, part), "border-top-right-radius"), part).toBe("3px");
        }
      },
      status: "holds",
    },
    {
      id: "Meter.transition-duration.time",
      says: "transitionDuration is the time in milliseconds that the fill takes to a new amount",
      about: "prop transitionDuration",
      fixture: bare({ transitionDuration: 1200 }),
      assert: (rendered) => {
        const duration = () => computed(partOf(rendered, "bar"), "transition-duration");
        expect(duration(), "1200").toBe("1.2s");
        rendered.update({ transitionDuration: undefined });
        expect(duration(), "not given").toBe("0.3s");
      },
      status: "holds",
    },
    ...(
      [
        ["size", "--meter-size", 30, pixelsInRem(30)],
        ["radius", "--meter-radius", 3, pixelsInRem(3)],
        ["transitionDuration", "--meter-transition-duration", 1200, "1200ms"],
      ] as const
    ).map(
      ([prop, variable, given, written]) =>
        ({
          id: `Meter.variable.${prop}`,
          says: `${prop} writes ${variable} on the root, where a style of the app can change it`,
          about: `variable ${variable}`,
          fixture: bare({ [prop]: given }),
          assert: ({ root }: Rendered) => {
            expect(computed(root, variable), prop).toBe(written);
          },
          status: "holds",
        }) as const,
    ),
  ],
};
