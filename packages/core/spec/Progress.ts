import { expect } from "vite-plus/test";
import {
  backgroundOf,
  brandShades,
  computed,
  computedAs,
  fixture,
  radiusLengths,
  testColours,
  textOf,
  unbuilt,
} from "#/spec/fixtures.ts";
import type {
  ComponentName,
  ContractId,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  Reference,
} from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite, onMember, outsideItsRoot } from "#/spec/system-props.ts";

const reference = {
  props: [
    "value",
    "indeterminate",
    "color",
    "striped",
    "animated",
    "aria-label",
    "withAria",
    "size",
    "radius",
    "autoContrast",
    "transitionDuration",
    "orientation",
  ],
  parts: ["root", "section"],
  variables: [
    "--progress-size",
    "--progress-radius",
    "--progress-transition-duration",
    "--progress-section-size",
    "--progress-section-color",
    "--progress-label-color",
  ],
  exports: ["ProgressRoot", "ProgressSection", "ProgressLabel"],
  polymorphic: false,
} as const satisfies Reference;

type ProgressEntry = FunctionEntry<typeof reference>;

const section = { of: "Progress.Section", part: "root" } as const;
const label = { of: "Progress.Label", part: "root" } as const;

const { salmon, olive } = testColours;

const progress = (props: Props = {}): Node<"Progress"> =>
  unbuilt("Progress", { value: 40, "aria-label": "Upload", ...props });

const sections = (root: Props, ...given: readonly Props[]): Node<"Progress.Root"> =>
  unbuilt(
    "Progress.Root",
    root,
    given.map((props, index) =>
      unbuilt("Progress.Section", { "aria-label": `Part ${index}`, ...props }, [
        fixture("Progress.Label", {}, `Part ${index}`),
      ]),
    ),
  );

const still = { transitionDuration: 0 };

const travel = (lit: HTMLElement, axis: "x" | "y"): number => {
  const passing = lit.getAnimations().find((moving) => moving instanceof CSSAnimation);
  if (passing === undefined) throw new Error("the light does not move");
  const duration = Number(passing.effect?.getComputedTiming().duration);
  const [across = Number.NaN, up = Number.NaN] = computed(lit, "background-size")
    .split(" ")
    .map(Number.parseFloat);
  const room = 100 - (axis === "x" ? across : up);
  passing.pause();
  const [early = 0, late = 0] = [1, duration - 1].map((time) => {
    passing.currentTime = time;
    return room * Number.parseFloat(computed(lit, `background-position-${axis}`));
  });
  passing.play();
  return Math.sign(late - early);
};

const endsOfThePass = (track: HTMLElement, passing: HTMLElement) => {
  const pass = passing
    .getAnimations()
    .find(
      (moving) =>
        moving.effect instanceof KeyframeEffect &&
        moving.effect.getKeyframes().some((frame) => "transform" in frame),
    );
  if (pass === undefined) throw new Error("the section does not pass");
  const duration = Number(pass.effect?.getComputedTiming().duration);
  pass.pause();
  const ends = [0, duration - 1].map((time) => {
    pass.currentTime = time;
    const [outer, inner] = [track.getBoundingClientRect(), passing.getBoundingClientRect()];
    return {
      left: inner.right <= outer.left + 1,
      right: inner.left >= outer.right - 1,
      below: inner.top >= outer.bottom - 1,
      above: inner.bottom <= outer.top + 1,
    };
  });
  pass.play();
  return ends.map((end) => Object.entries(end).flatMap(([side, isPast]) => (isPast ? side : [])));
};

const expectAtRest = (lit: HTMLElement, toward: "to right" | "to top"): void => {
  expect(computed(lit, "background-size"), "the light's room").toBe("auto");
  expect(computed(lit, "background-image"), "its light").toMatch(
    / 45%, rgba\(255, 255, 255, 0\.\d+\)\)$/,
  );
  expect(computed(lit, "background-image"), "its way").toContain(toward);
};

const valueAttributes = [
  "role",
  "aria-valuemin",
  "aria-valuemax",
  "aria-valuenow",
  "aria-valuetext",
] as const;

const read = (element: HTMLElement) => valueAttributes.map((name) => element.getAttribute(name));

const corners = (element: HTMLElement) =>
  [
    "border-top-left-radius",
    "border-top-right-radius",
    "border-bottom-right-radius",
    "border-bottom-left-radius",
  ].map((corner) => computed(element, corner));

const sizes = { xs: 3, sm: 4, md: 8, lg: 12, xl: 16 } as const;

const themed = (theme: Props, shown: Node<"Progress">) => ({
  ...shown,
  provider: { unbuilt: { theme } },
});

const entries: readonly ProgressEntry[] = [
  {
    id: "Progress.aria.value",
    says: "the section is a progressbar from 0 to 100 at value, read as that many percent, and follows a new value",
    about: "prop value",
    fixture: progress({ value: 20 }),
    assert: ({ at, update }) => {
      expect(read(at(section)), "at 20").toEqual(["progressbar", "0", "100", "20", "20%"]);
      update({ value: 55.5 });
      expect(read(at(section)), "at 55.5").toEqual(["progressbar", "0", "100", "55.5", "55.5%"]);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.several",
    says: "each section of one Progress.Root is a progressbar of its own, with its own value and name, and the root has no role",
    about: "export ProgressSection",
    fixture: sections({}, { value: 20 }, { value: 30 }),
    assert: ({ root, all }) => {
      expect(all(section).map(read), "the sections").toEqual([
        ["progressbar", "0", "100", "20", "20%"],
        ["progressbar", "0", "100", "30", "30%"],
      ]);
      expect(
        all(section).map((each) => each.getAttribute("aria-label")),
        "their names",
      ).toEqual(["Part 0", "Part 1"]);
      expect(root.hasAttribute("role"), "a role on the root").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.without",
    says: "a Progress.Section with withAria={false} has no role and no value attribute, keeps its width and its label, and takes them back with withAria",
    about: "prop withAria",
    fixture: unbuilt("Progress.Root", { w: 200, ...still }, [
      unbuilt("Progress.Section", { value: 40, withAria: false }, "Documents"),
    ]),
    assert: ({ at, update }) => {
      expect(read(at(section)), "without").toEqual([null, null, null, null, null]);
      expect(at(section).getBoundingClientRect().width, "its width").toBe(80);
      expect(at(section).textContent, "its text").toBe("Documents");
      update({ withAria: true, "aria-label": "Documents" }, 1);
      expect(read(at(section)), "with").toEqual(["progressbar", "0", "100", "40", "40%"]);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.over-given",
    says: "a role and an aria-valuenow given to a Progress.Section do not replace its own, an aria-valuetext does, and all of them land on it with withAria={false}",
    about: "prop withAria",
    fixture: sections(
      {},
      { value: 40, role: "meter", "aria-valuenow": 7, "aria-valuetext": "seven" },
    ),
    assert: ({ at, update }) => {
      expect(read(at(section)), "with").toEqual(["progressbar", "0", "100", "40", "seven"]);
      update({ withAria: false }, 1);
      expect(read(at(section)), "without").toEqual(["meter", null, null, "7", "seven"]);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.out-of-range",
    says: "a value over 100 fills the whole track, and the progressbar reads 100 as its value and the given one as its text",
    about: "prop value",
    fixture: progress({ value: 120, w: 200, ...still }),
    assert: ({ at }) => {
      expect(at(section).getBoundingClientRect().width, "its width").toBe(200);
      expect(at(section).getAttribute("aria-valuenow"), "aria-valuenow").toBe("100");
      expect(at(section).getAttribute("aria-valuetext"), "aria-valuetext").toBe("120%");
    },
    status: "holds",
  },
  {
    id: "Progress.value.absent",
    says: "a Progress with no value is at 0",
    about: "prop value",
    fixture: unbuilt("Progress", { "aria-label": "Upload", ...still }),
    assert: ({ at }) => {
      expect(read(at(section)), "what is read").toEqual(["progressbar", "0", "100", "0", "0%"]);
      expect(at(section).getBoundingClientRect().width, "its width").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.value-text",
    says: "aria-valuetext replaces the percentage a screen reader reads, on the section and not on the root, with indeterminate too",
    about: "prop value",
    fixture: progress({ "aria-valuetext": "2 of 5 files" }),
    assert: ({ root, at, update }) => {
      expect(at(section).getAttribute("aria-valuetext"), "the section's").toBe("2 of 5 files");
      expect(root.hasAttribute("aria-valuetext"), "the root's").toBe(false);
      update({ indeterminate: true });
      expect(at(section).getAttribute("aria-valuetext"), "indeterminate").toBe("2 of 5 files");
      update({ "aria-valuetext": undefined });
      expect(at(section).hasAttribute("aria-valuetext"), "with none").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.aria",
    says: "indeterminate writes data-indeterminate on the section and leaves its progressbar without a value or a value text, and indeterminate={false} reads the value again",
    about: "prop indeterminate",
    fixture: progress({ indeterminate: true }),
    assert: async ({ at, axe, update }) => {
      expect(read(at(section)), "on").toEqual(["progressbar", "0", "100", null, null]);
      expect(at(section).hasAttribute("data-indeterminate"), "data-indeterminate").toBe(true);
      expect(at(section).getAttribute("aria-label"), "its name").toBe("Upload");
      expect(await axe(), "axe").toEqual([]);
      update({ indeterminate: false });
      expect(read(at(section)), "off").toEqual(["progressbar", "0", "100", "40", "40%"]);
      expect(at(section).hasAttribute("data-indeterminate"), "no attribute").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.without-aria",
    says: "a Progress.Section with indeterminate and withAria={false} looks indeterminate and has no role or value",
    about: "prop indeterminate",
    fixture: sections({ w: 200, ...still }, { value: 10, indeterminate: true, withAria: false }),
    assert: ({ at }) => {
      expect(read(at(section)), "what is read").toEqual([null, null, null, null, null]);
      expect(at(section).hasAttribute("data-indeterminate"), "data-indeterminate").toBe(true);
      expect(at(section).offsetWidth, "its width").toBe(80);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.pass",
    says: "an indeterminate section is 40 percent of the track whatever its value, and passes from before the track to past its end, in the direction of the text, or upwards when vertical",
    about: "prop indeterminate",
    fixture: progress({ value: 90, indeterminate: true, w: 200, ...still }),
    assert: ({ root, at, update }) => {
      const pass = () => endsOfThePass(root, at(section));
      expect(at(section).offsetWidth, "its width").toBe(80);
      expect(pass(), "ltr").toEqual([["left"], ["right"]]);
      update({ dir: "rtl" });
      expect(pass(), "rtl").toEqual([["right"], ["left"]]);
      update({ dir: "ltr", orientation: "vertical", h: 200, w: undefined });
      expect(at(section).offsetHeight, "its height").toBe(80);
      expect(pass(), "vertical").toEqual([["below"], ["above"]]);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.animated",
    says: "indeterminate and animated together pass the section along the track and the light along the section, right to left under dir rtl",
    about: "prop indeterminate",
    fixture: progress({ indeterminate: true, animated: true, w: 200, ...still }),
    assert: ({ root, at, update }) => {
      const both = () => {
        const lit = at(section);
        const [passing, light] = lit.getAnimations();
        const timings = [passing, light].map((moving) => moving?.effect?.getComputedTiming());
        return timings.map((timing) => [timing?.duration, timing?.direction]);
      };
      expect(both(), "ltr").toEqual([
        [1500, "normal"],
        [2200, "normal"],
      ]);
      update({ dir: "rtl" });
      expect(both(), "rtl").toEqual([
        [1500, "normal"],
        [2200, "reverse"],
      ]);
      expect(endsOfThePass(root, at(section)), "the pass").toEqual([["right"], ["left"]]);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.corners",
    says: "an indeterminate section rounds all its corners wherever it stands among others, lying and vertical",
    about: "prop indeterminate",
    fixture: sections(
      { radius: 5 },
      { value: 20 },
      { value: 20, indeterminate: true },
      { value: 20 },
    ),
    assert: ({ root, all, update }) => {
      const middle = () => all(section).map(corners)[1];
      expect(middle(), "lying").toEqual(["5px", "5px", "5px", "5px"]);
      update({ orientation: "vertical", h: 200 });
      expect(root.dataset.orientation, "data-orientation").toBe("vertical");
      expect(middle(), "vertical").toEqual(["5px", "5px", "5px", "5px"]);
    },
    status: "holds",
  },
  {
    id: "Progress.indeterminate.reduced-motion",
    says: "under prefers-reduced-motion: reduce an indeterminate section rests at the start of the track, lying, vertical and with animated",
    about: "prop indeterminate",
    fixture: progress({ indeterminate: true, w: 200 }),
    media: { reducedMotion: true },
    assert: ({ root, at, update }) => {
      const rest = () => {
        const [outer, inner] = [root, at(section)].map((each) => each.getBoundingClientRect());
        return [
          at(section).getAnimations().length,
          (inner?.left ?? 0) - (outer?.left ?? 0),
          (outer?.bottom ?? 0) - (inner?.bottom ?? 0),
        ];
      };
      expect(rest(), "lying").toEqual([0, 0, 0]);
      update({ animated: true });
      expect(rest(), "animated").toEqual([0, 0, 0]);
      update({ orientation: "vertical", h: 200, w: undefined });
      expect(rest(), "vertical").toEqual([0, 0, 0]);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.label",
    says: "aria-label names the section and does not reach the root",
    about: "prop aria-label",
    fixture: progress({ "aria-label": "Upload" }),
    assert: ({ root, at }) => {
      expect(at(section).getAttribute("aria-label"), "the section's").toBe("Upload");
      expect(root.hasAttribute("aria-label"), "the root's").toBe(false);
      expect(at(section).hasAttribute("aria-labelledby"), "aria-labelledby").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Progress.aria.violations",
    says: "named sections with labels have no accessibility violations",
    about: "every part",
    fixture: sections({ size: "xl" }, { value: 40 }, { value: 30, color: "green" }),
    assert: async ({ axe }) => {
      expect(await axe(), "axe").toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Progress.value.width",
    says: "the section fills value percent of the root's width, sections follow each other, and together they never pass the root",
    about: "variable --progress-section-size",
    fixture: sections({ w: 200, ...still }, { value: 20 }, { value: 30 }),
    assert: ({ root, all, update }) => {
      const spans = () =>
        all(section).map((each) => {
          const { left, width } = each.getBoundingClientRect();
          return [left - root.getBoundingClientRect().left, width];
        });
      expect(spans(), "20 and 30").toEqual([
        [0, 40],
        [40, 60],
      ]);
      update({ value: 100 }, 3);
      const [[, first = 0] = [], [, second = 0] = []] = spans();
      expect(first + second, "20 and 100").toBeCloseTo(200, 1);
    },
    status: "holds",
  },
  {
    id: "Progress.shine.toggle",
    says: "shine, which the reference calls striped, writes data-shine and lights the leading end of the section, and shine={false} neither",
    about: "prop striped",
    fixture: progress({ shine: true }),
    assert: ({ at, update }) => {
      const drawn = () => computed(at(section), "background-image").startsWith("linear-gradient(");
      expect(at(section).hasAttribute("data-shine"), "shine").toBe(true);
      expect(drawn(), "its light").toBe(true);
      update({ shine: false });
      expect(at(section).hasAttribute("data-shine"), "shine={false}").toBe(false);
      expect(drawn(), "no light").toBe(false);
    },
    status: "holds",
    decision: "Q585",
  },
  {
    id: "Progress.shine.right-to-left",
    says: "under dir rtl the light rests at the left end of a horizontal section and at the top of a vertical one, and an animated light passes from right to left",
    about: "prop striped",
    fixture: progress({ shine: true, dir: "rtl" }),
    assert: ({ at, update }) => {
      const light = () => computed(at(section), "background-image");
      expect(light(), "rtl").toContain("to left");
      update({ animated: true });
      expect([light().includes("to left"), travel(at(section), "x")], "rtl, animated").toEqual([
        true,
        -1,
      ]);
      update({ orientation: "vertical", h: 200 });
      expect([light().includes("to top"), travel(at(section), "y")], "rtl, vertical").toEqual([
        true,
        -1,
      ]);
      update({ dir: "ltr", orientation: "horizontal" });
      expect([light().includes("to left"), travel(at(section), "x")], "ltr").toEqual([false, 1]);
    },
    status: "holds",
  },
  {
    id: "Progress.shine.under-text",
    says: "the light of a section that holds text is weaker than that of an empty one",
    about: "prop striped",
    fixture: unbuilt("Progress.Root", { size: 20 }, [
      unbuilt("Progress.Section", { value: 40, shine: true, "aria-label": "With text" }, [
        fixture("Progress.Label", {}, "With text"),
      ]),
      unbuilt("Progress.Section", { value: 40, shine: true, "aria-label": "Empty" }),
    ]),
    assert: ({ all }) => {
      const lights = all(section).map(
        (one) => /rgba\([^)]+, 0\.\d+\)/.exec(computed(one, "background-image"))?.[0],
      );
      expect(lights, "with text, then empty").toEqual([
        "rgba(255, 255, 255, 0.15)",
        "rgba(255, 255, 255, 0.5)",
      ]);
    },
    status: "holds",
  },
  {
    id: "Progress.animated.toggle",
    says: "animated writes data-animated and data-shine on the section, passes a light along it at a steady speed, and animated={false} does none of it",
    about: "prop animated",
    fixture: progress({ animated: true, shine: false }),
    assert: ({ at, update }) => {
      const written = () =>
        ["data-shine", "data-animated"].map((name) => at(section).hasAttribute(name));
      expect(written(), "animated").toEqual([true, true]);
      expect(computed(at(section), "background-image"), "its light").toContain("linear-gradient(");
      expect(at(section).getAnimations().length, "its animation").toBe(1);
      expect(computed(at(section), "animation-timing-function"), "its speed").toBe("linear");
      update({ animated: false });
      expect(written(), "animated={false}").toEqual([false, false]);
      expect(computed(at(section), "background-image"), "no light").toBe("none");
      expect(at(section).getAnimations().length, "no animation").toBe(0);
    },
    status: "holds",
    decision: "Q585",
  },
  {
    id: "Progress.animated.reduced-motion",
    says: "under prefers-reduced-motion: reduce animated rests its light at the leading end, and a new value shows at once",
    about: "prop animated",
    fixture: progress({ animated: true, transitionDuration: 1000 }),
    media: { reducedMotion: true },
    assert: ({ at, update }) => {
      expectAtRest(at(section), "to right");
      update({ value: 80 });
      expect(at(section).getAnimations().length, "animations").toBe(0);
    },
    status: "holds",
  },
  {
    id: "Progress.orientation.vertical-reduced-motion",
    says: "under prefers-reduced-motion: reduce a vertical animated section rests its light at the top, and a new value shows at once",
    about: "prop orientation",
    fixture: progress({
      orientation: "vertical",
      h: 200,
      animated: true,
      transitionDuration: 1000,
    }),
    media: { reducedMotion: true },
    assert: ({ at, update }) => {
      expectAtRest(at(section), "to top");
      update({ value: 80 });
      expect(at(section).getAnimations().length, "animations").toBe(0);
      expect(at(section).getBoundingClientRect().height, "its height").toBe(160);
    },
    status: "holds",
  },
  {
    id: "Progress.color.palette",
    says: "color paints the section with a palette, the same as its shade 6, with another shade of it, or with a CSS colour",
    about: "prop color",
    fixture: progress({ color: "green" }),
    assert: ({ at, update }) => {
      const palette = backgroundOf(at(section));
      update({ color: "green.6" });
      expect(backgroundOf(at(section)), "green.6").toBe(palette);
      update({ color: "green.3" });
      expect(backgroundOf(at(section)), "green.3").not.toBe(palette);
      update({ color: salmon });
      expect(backgroundOf(at(section)), "a CSS colour").toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Progress.color.default",
    says: "with no color the section takes the theme's primary colour",
    about: "prop color",
    fixture: themed({ primaryColor: "brand", colors: { brand: brandShades } }, progress()),
    assert: ({ at }) => {
      expect(backgroundOf(at(section)), "the primary colour").toBe(salmon);
    },
    status: "holds",
  },
  ...(["light", "dark"] as const).map((scheme): ProgressEntry => ({
    id: `Progress.color.default-shade-${scheme}`,
    says: `in the ${scheme} scheme a section with no color takes the primary palette at the theme's primaryShade for that scheme, and the text color="primary" has on it, white with autoContrast={false}`,
    about: "prop color",
    fixture: {
      ...progress(),
      provider: {
        unbuilt: {
          theme: {
            primaryColor: "brand",
            primaryShade: scheme === "light" ? { light: 3, dark: 8 } : { light: 8, dark: 3 },
            colors: { brand: brandShades },
          },
          defaultColorScheme: scheme,
        },
      },
    },
    assert: ({ at, update }) => {
      const look = () => [backgroundOf(at(section)), textOf(at(section))];
      const byDefault = look();
      expect(byDefault[0], "with no color").toBe(olive);
      update({ color: "primary" });
      expect(look(), 'color="primary"').toEqual(byDefault);
      update({ color: undefined, autoContrast: false });
      expect(look(), "autoContrast={false}").toEqual([olive, "rgb(255, 255, 255)"]);
    },
    status: "holds",
  })),
  {
    id: "Progress.color.class",
    says: "a class that sets --progress-section-color paints a section given no color, whatever the theme's primaryShade",
    about: "variable --progress-section-color",
    fixture: themed({ primaryShade: 3 }, progress({ classes: { section: "spec-section-color" } })),
    assert: ({ at }) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`.spec-section-color{--progress-section-color:${salmon}}`);
      document.adoptedStyleSheets.push(sheet);
      const painted = backgroundOf(at(section));
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter((each) => each !== sheet);
      expect(painted, "the class's colour").toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Progress.color.per-section",
    says: "each section of a Progress.Root takes its own color",
    about: "prop color",
    fixture: sections({}, { value: 20, color: salmon }, { value: 30, color: olive }),
    assert: ({ all }) => {
      expect(all(section).map(backgroundOf), "the sections").toEqual([salmon, olive]);
    },
    status: "holds",
  },
  {
    id: "Progress.auto-contrast.label",
    says: "the label's text is black or white, whichever reads better on a CSS colour, and a palette's own text on a palette or with no color, and white with autoContrast={false}",
    about: "prop autoContrast",
    fixture: sections(
      {},
      { value: 30, color: "#ffff00" },
      { value: 30, color: "yellow" },
      { value: 30 },
    ),
    assert: ({ all, update }) => {
      const white = "rgb(255, 255, 255)";
      const texts = () => all(label).map(textOf);
      const [onCssYellow, onYellow, onThePrimary] = texts();
      expect(onCssYellow, "on #ffff00").toBe("color(srgb-linear 0 0 0)");
      expect(onYellow, "on yellow").not.toBe(white);
      expect(onThePrimary, "on the primary colour").not.toBe(onYellow);
      update({ autoContrast: false });
      expect(texts(), "autoContrast={false}").toEqual([white, white, white]);
    },
    status: "holds",
  },
  {
    id: "Progress.size.scale",
    says: "each key of the progress-size scale sets --progress-size, which is the height of the track, and md is the default",
    about: "prop size",
    fixture: progress(),
    assert: ({ root, update }) => {
      expect(root.getBoundingClientRect().height, "unset").toBe(sizes.md);
      for (const [size, height] of Object.entries(sizes)) {
        update({ size });
        expect(root.getBoundingClientRect().height, size).toBe(height);
      }
    },
    status: "holds",
  },
  {
    id: "Progress.size.value",
    says: "a size of 20 is 20 pixels, written in rem, and a CSS length is the height as given",
    about: "variable --progress-size",
    fixture: progress({ size: 20 }),
    assert: ({ root, update }) => {
      expect(computed(root, "--progress-size"), "--progress-size of 20").toBe("1.25rem");
      expect(root.getBoundingClientRect().height, "20").toBe(20);
      update({ size: "2rem" });
      expect(root.getBoundingClientRect().height, "2rem").toBe(32);
    },
    status: "holds",
  },
  {
    id: "Progress.size.padding",
    says: "a padding on the root is inside its size, and a padding on a section inside its share",
    about: "prop size",
    fixture: sections({ size: 20, p: 4, w: 208, ...still }, { value: 20, p: 6 }),
    assert: ({ root, at }) => {
      expect(root.getBoundingClientRect().height, "the track").toBe(20);
      expect(at(section).getBoundingClientRect().width, "the section").toBe(40);
    },
    status: "holds",
  },
  {
    id: "Progress.radius.value",
    says: "radius rounds the track and the filled ends by a key of the radius scale, a number of pixels or a CSS length",
    about: "prop radius",
    fixture: progress(),
    assert: ({ root, at, update }) => {
      const rounded = (length: string) => Array.from({ length: 4 }, () => length);
      for (const [radius, length] of [
        ...Object.entries(radiusLengths),
        [0, "0px"],
        [5, "5px"],
        ["3px", "3px"],
      ] as const) {
        update({ radius });
        expect(corners(root), `the track at ${radius}`).toEqual(rounded(length));
        expect(corners(at(section)), `the section at ${radius}`).toEqual(rounded(length));
      }
    },
    status: "holds",
  },
  {
    id: "Progress.radius.default",
    says: "with no radius the corners are half the size",
    about: "variable --progress-radius",
    fixture: progress({ size: "lg" }),
    assert: ({ root }) => {
      expect(corners(root), "with no theme").toEqual(["6px", "6px", "6px", "6px"]);
    },
    status: "holds",
  },
  {
    id: "Progress.radius.theme-default",
    says: "with no radius the corners take the theme's defaultRadius when it has one",
    about: "prop radius",
    fixture: themed({ defaultRadius: "xs" }, progress({ size: "lg" })),
    assert: ({ root }) => {
      expect(corners(root), "with defaultRadius xs").toEqual(["2px", "2px", "2px", "2px"]);
    },
    status: "holds",
  },
  {
    id: "Progress.radius.ends",
    says: "of several sections only the first rounds its start and only the last its end",
    about: "prop radius",
    fixture: sections({ radius: 5 }, { value: 20 }, { value: 20 }, { value: 20 }),
    assert: ({ all }) => {
      expect(all(section).map(corners), "the sections").toEqual([
        ["5px", "0px", "0px", "5px"],
        ["0px", "0px", "0px", "0px"],
        ["0px", "5px", "5px", "0px"],
      ]);
    },
    status: "holds",
  },
  {
    id: "Progress.transition.duration",
    says: "a section reaches a new value in 300ms, or in transitionDuration milliseconds",
    about: "prop transitionDuration",
    fixture: progress(),
    assert: ({ root, at, update }) => {
      expect(computed(at(section), "transition-duration"), "unset").toBe("0.3s");
      update({ transitionDuration: 500 });
      expect(computed(root, "--progress-transition-duration"), "the variable").toBe("500ms");
      expect(computed(at(section), "transition-duration"), "500").toBe("0.5s");
      update({ value: 80 });
      expect(
        at(section)
          .getAnimations()
          .map((animation) => Reflect.get(animation, "transitionProperty")),
        "what moves",
      ).toEqual(["width"]);
    },
    status: "holds",
  },
  {
    id: "Progress.variables.transition-duration",
    says: "--progress-transition-duration given in the root's style times the sections",
    about: "variable --progress-transition-duration",
    fixture: progress({ style: { "--progress-transition-duration": "750ms" } }),
    assert: ({ at }) => {
      expect(computed(at(section), "transition-duration"), "750ms").toBe("0.75s");
    },
    status: "holds",
  },
  {
    id: "Progress.variables.colors",
    says: "--progress-section-color given in a section's style paints it, and --progress-label-color its label",
    about: "variable --progress-section-color",
    fixture: sections(
      {},
      {
        value: 40,
        style: { "--progress-section-color": olive, "--progress-label-color": salmon },
      },
    ),
    assert: ({ at }) => {
      expect(backgroundOf(at(section)), "the section").toBe(olive);
      expect(textOf(at(label)), "the label").toBe(salmon);
    },
    status: "holds",
  },
  {
    id: "Progress.orientation.vertical",
    says: "orientation=vertical writes data-orientation, makes size the width of the track, fills it from the bottom, stacks the sections upwards, and moves the height",
    about: "prop orientation",
    fixture: sections({ orientation: "vertical", h: 200, radius: 5 }, { value: 20 }, { value: 30 }),
    assert: ({ root, all, at }) => {
      expect(root.dataset.orientation, "data-orientation").toBe("vertical");
      const track = root.getBoundingClientRect();
      expect([track.width, track.height], "the track").toEqual([8, 200]);
      expect(
        all(section).map((each) => {
          const { bottom, height, width } = each.getBoundingClientRect();
          return [track.bottom - bottom, height, width];
        }),
        "the sections",
      ).toEqual([
        [0, 40, 8],
        [40, 60, 8],
      ]);
      expect(all(section).map(corners), "their corners").toEqual([
        ["0px", "0px", "5px", "5px"],
        ["5px", "5px", "0px", "0px"],
      ]);
      expect(computed(at(section), "transition-property"), "what moves").toBe("height");
      expect(computed(at(label), "writing-mode"), "the label").toBe("vertical-rl");
    },
    status: "holds",
  },
  {
    id: "Progress.orientation.vertical-light",
    says: "a vertical animated section passes its light up the height",
    about: "prop orientation",
    fixture: progress({ orientation: "vertical", h: 200, animated: true }),
    assert: ({ root, at, update }) => {
      const look = () =>
        ["background-image", "animation-name"].map((name) => computed(at(section), name));
      const vertical = look();
      expect(vertical, "drawn and moving").not.toContain("none");
      expect(vertical[0], "its way").toContain("to top");
      update({ orientation: "horizontal" });
      expect(root.dataset.orientation, "data-orientation").toBe("horizontal");
      expect(look(), "horizontal").not.toEqual(vertical);
      expect(look()[1], "another motion").not.toBe(vertical[1]);
      update({ orientation: undefined });
      expect(root.hasAttribute("data-orientation"), "unset").toBe(false);
    },
    status: "holds",
  },
  {
    id: "Progress.label.look",
    says: "a Progress.Label is one line that cannot be selected, cut with an ellipsis, 0.65 of size high up to 18 pixels",
    about: "export ProgressLabel",
    fixture: sections({ size: 20 }, { value: 40 }),
    assert: ({ at, update }) => {
      const text = at(label);
      expect(computed(text, "font-size"), "at 20").toBe("13px");
      expect(computed(text, "white-space"), "white-space").toBe(
        computedAs("white-space", "nowrap"),
      );
      expect(computed(text, "text-overflow"), "text-overflow").toBe("ellipsis");
      expect(computed(text, "user-select"), "user-select").toBe("none");
      update({ size: 60 });
      expect(computed(text, "font-size"), "at 60").toBe("18px");
    },
    status: "holds",
  },
  {
    id: "Progress.label.variable",
    says: "--progress-label-color is on the section, whose label reads it",
    about: "variable --progress-label-color",
    fixture: sections({}, { value: 40, color: "#ffff00" }),
    assert: ({ at }) => {
      const variable = computed(at(section), "--progress-label-color");
      expect(textOf(at(label)), "the label").toBe(computedAs("color", variable));
    },
    status: "holds",
  },
  {
    id: "Progress.statics.members",
    says: "Progress carries Progress.Root, Progress.Section and Progress.Label, the components the library exports",
    about: "export ProgressRoot",
    fixture: progress(),
    assert: ({ exports }) => {
      for (const member of ["Root", "Section", "Label"]) {
        expect(Reflect.get(Object(exports["Progress"]), member), member).toBe(
          exports[`Progress${member}`],
        );
      }
    },
    status: "holds",
  },
  {
    id: "Progress.theme.root-defaults",
    says: "a theme's ProgressRoot defaults reach the root of a Progress, and the caller's prop wins",
    about: "shared theme defaults",
    fixture: themed({ components: { ProgressRoot: { defaultProps: { size: 20 } } } }, progress()),
    assert: ({ root, update }) => {
      expect(root.getBoundingClientRect().height, "the theme's").toBe(20);
      update({ size: 30 });
      expect(root.getBoundingClientRect().height, "the caller's").toBe(30);
    },
    status: "holds",
  },
  {
    id: "Progress.compound-root.children",
    says: "Progress.Root, Progress.Section and Progress.Label each render their children",
    about: "every part",
    fixture: sections({}, { value: 40 }),
    assert: ({ root, at }) => {
      expect(root.contains(at(section)), "in the root").toBe(true);
      expect(at(section).contains(at(label)), "in the section").toBe(true);
      expect(at(label).textContent, "in the label").toBe("Part 0");
    },
    status: "holds",
  },
];

const statuses = {
  ...layoutStatuses,
  "static classes": "holds",
  renderRoot: undefined,
} as const;

const aMember = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const memberStatuses = {
  ...statuses,
  "mod over the component's data attributes": undefined,
  vars: undefined,
  "static varsResolver": undefined,
} as const;

const members = ["ProgressSection", "ProgressLabel"] as const;

type Member = (typeof members)[number];

function parted(root: Props, given: Readonly<Partial<Record<Member, Props>>> = {}): Fixture {
  return unbuilt("ProgressRoot", root, [
    unbuilt("ProgressSection", { value: 40, "aria-label": "Upload", ...given.ProgressSection }, [
      unbuilt("ProgressLabel", given.ProgressLabel ?? {}, "Documents"),
    ]),
  ]);
}

const wholeParts = new Set(["statics.classes"]);

const whole = memberSuite({
  component: "Progress",
  id: (area) => `Progress.${area}` as ContractId,
  reference: reference,
  fixture: (props) => unbuilt("Progress", { value: 40, "aria-label": "Upload", ...props }),
  statuses,
}).filter(({ id }) => !wholeParts.has(id.slice("Progress.".length)));

const compound = memberSuite({
  component: "ProgressRoot",
  id: (area) => `Progress.compound-${area}` as ContractId,
  reference: { ...reference, parts: ["root", "section", "label"] },
  fixture: (props) => parted(props),
  statuses,
});

const staticClasses = (component: ComponentName, id: ContractId): MemberEntry => ({
  id,
  says: `${component}: ${component}.classes maps the root, the section and the label to their stable classes`,
  about: "every part",
  fixture: parted({}),
  assert: ({ exports, classOf }) => {
    expect(Reflect.get(Object(exports[component]), "classes"), "static classes").toEqual(
      Object.fromEntries(
        ["root", "section", "label"].map((part) => [part, classOf({ of: component, part })]),
      ),
    );
  },
  status: "holds",
});

function memberEntries(name: Member, part: "section" | "label"): MemberEntry[] {
  const suite = memberSuite({
    component: name,
    id: (area) => `Progress.${part}-${area}` as ContractId,
    reference: { ...aMember, stateFromTheSdk: true },
    fixture: (props) => parted({}, { [name]: props }),
    statuses: memberStatuses,
  });
  return [
    ...suite.map((entry) => onMember(name, members, entry)),
    outsideItsRoot(
      name,
      `Progress.${name.slice("Progress".length)}`,
      "Progress.Root",
      `Progress.${part}-context.outside` as ContractId,
    ),
  ];
}

const unstyledMembers: MemberEntry = {
  id: "Progress.unstyled.members",
  says: "ProgressRoot: unstyled takes the look off the root, its sections and their labels",
  about: "every part",
  fixture: parted({ unstyled: true }),
  assert: ({ root, at }) => {
    expect(computed(root, "overflow"), "the root").toBe("visible");
    expect(computed(at({ of: "ProgressSection", part: "root" }), "display"), "the section").toBe(
      "block",
    );
    expect(computed(at({ of: "ProgressLabel", part: "root" }), "user-select"), "the label").toBe(
      "auto",
    );
  },
  status: "holds",
};

const memberSuites: readonly MemberEntry[] = [
  ...whole,
  staticClasses("Progress", "Progress.statics.classes"),
  ...compound,
  ...memberEntries("ProgressSection", "section"),
  ...memberEntries("ProgressLabel", "label"),
  unstyledMembers,
];

export const progressSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [...entries, ...memberSuites],
};
