import { expect, vi } from "vite-plus/test";
import { carouselSlideEntries } from "#/spec/carousel-slide.ts";
import { computed, fixture, unbuilt, pixelsInRem } from "#/spec/fixtures.ts";
import type {
  FunctionEntry,
  FunctionSpec,
  Node,
  Props,
  PropsOf,
  Reference,
  Rendered,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";
import { rootPromises } from "#/spec/system-props.ts";

const reference = {
  props: [
    "autoplay",
    "children",
    "controlSize",
    "controlsOffset",
    "options",
    "getApi",
    "getIndicatorProps",
    "getPlayControlProps",
    "height",
    "includeGapInSize",
    "initialSlide",
    "nextControlIcon",
    "nextControlProps",
    "onNextSlide",
    "onPreviousSlide",
    "onSlideChange",
    "orientation",
    "previousControlIcon",
    "previousControlProps",
    "slideGap",
    "slideSize",
    "type",
    "withControls",
    "withIndicators",
    "withKeyboardEvents",
  ],
  parts: [
    "root",
    "viewport",
    "container",
    "slide",
    "controls",
    "control",
    "playControl",
    "indicators",
    "indicator",
  ],
  variables: [
    "--carousel-control-size",
    "--carousel-controls-offset",
    "--carousel-height",
    "--carousel-slide-gap",
    "--carousel-slide-size",
  ],
  exports: ["CarouselSlide"],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

type CarouselEntry = FunctionEntry<typeof reference>;

type CarouselProps = Partial<PropsOf<"Carousel">>;

const slidesOf = (count: number) =>
  Array.from({ length: count }, (_, index) => fixture("CarouselSlide", {}, `Slide ${index}`));

const still = { "aria-label": "Photos", height: 120, style: { width: "400px" } } as const;

const carousel = (props: CarouselProps = {}, count = 3): Node<"Carousel"> =>
  fixture("Carousel", { ...still, ...props }, slidesOf(count));

const untyped = (props: Props): Node<"Carousel"> =>
  unbuilt(
    "Carousel",
    { "aria-label": "Photos", autoplay: true, withIndicators: true, ...props },
    slidesOf(3),
  );

const instant = { reducedMotion: true } as const;

const statusOf = ({ container }: Rendered) =>
  container.querySelector('[role="status"]')?.textContent;

const shows = (rendered: Rendered, slide: number, count = 3) =>
  vi.waitFor(() => expect(statusOf(rendered)).toBe(`Slide ${slide} of ${count}`));

const controlsOf = ({ all }: Rendered) => {
  const [previous, next] = all({ part: "control" });
  if (previous === undefined || next === undefined) throw new Error("It has no two controls.");
  return { previous, next };
};

const slideWidth = ({ all }: Rendered) =>
  all({ of: "CarouselSlide", part: "root" })[0]?.getBoundingClientRect().width ?? Number.NaN;

const gapOf = ({ all }: Rendered) => {
  const [one, two] = all({ of: "CarouselSlide", part: "root" });
  if (one === undefined || two === undefined) throw new Error("It has no two slides.");
  return two.getBoundingClientRect().left - one.getBoundingClientRect().right;
};

const {
  "mod over the component's data attributes": _behaviourWrites,
  renderRoot: _polymorphic,
  ...statuses
} = { ...layoutStatuses, "static classes": "holds" } as const;

const onceMeasured = (entry: CarouselEntry): CarouselEntry => ({
  ...entry,
  assert: async (rendered) => {
    await vi.waitFor(() => expect(rendered.parts()).toContain("indicator"));
    await entry.assert(rendered);
  },
});

const calls: string[] = [];

const recorded = (name: string) => () => {
  calls.push(name);
};

const handlers = {
  onNextSlide: recorded("next"),
  onPreviousSlide: recorded("previous"),
};

const controlEntries: CarouselEntry[] = [
  {
    id: "Carousel.controls.default",
    says: "two buttons move the slides, named Previous slide and Next slide",
    about: "prop withControls",
    fixture: carousel(),
    media: instant,
    assert: async (rendered) => {
      const { previous, next } = controlsOf(rendered);
      expect([previous, next].map(({ localName }) => localName)).toEqual(["button", "button"]);
      expect([previous, next].map(({ ariaLabel }) => ariaLabel)).toEqual([
        "Previous slide",
        "Next slide",
      ]);
      await shows(rendered, 1);
      next.click();
      await shows(rendered, 2);
      previous.click();
      await shows(rendered, 1);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.off",
    says: "withControls={false} renders no controls",
    about: "prop withControls",
    fixture: carousel({ withControls: false }),
    assert: ({ parts }) => {
      expect(parts()).not.toContain("controls");
      expect(parts()).not.toContain("control");
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.ends",
    says: "a control with no slide on its side has data-inactive, aria-disabled=true and tabindex=-1, and the other none of them",
    about: "part control",
    fixture: carousel(),
    media: instant,
    assert: async (rendered) => {
      const { previous, next } = controlsOf(rendered);
      const off = (control: HTMLElement) => [
        control.hasAttribute("data-inactive"),
        control.ariaDisabled === "true",
        control.tabIndex === -1,
      ];
      await shows(rendered, 1);
      await vi.waitFor(() => expect(off(next)).toEqual([false, false, false]));
      expect(off(previous), "previous at the start").toEqual([true, true, true]);
      next.click();
      next.click();
      await shows(rendered, 3);
      await vi.waitFor(() => expect(off(next), "next at the end").toEqual([true, true, true]));
      expect(off(previous), "previous at the end").toEqual([false, false, false]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.press",
    says: "onNextSlide and onPreviousSlide run on each press of their control, at an end too",
    about: "prop onNextSlide",
    fixture: carousel(handlers),
    media: instant,
    assert: async (rendered) => {
      calls.length = 0;
      const { previous, next } = controlsOf(rendered);
      await shows(rendered, 1);
      previous.click();
      for (let press = 0; press < 3; press += 1) next.click();
      expect(calls).toEqual(["previous", "next", "next", "next"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.previous",
    says: "onPreviousSlide runs when the previous control is pressed, and onNextSlide does not",
    about: "prop onPreviousSlide",
    fixture: carousel({ ...handlers, initialSlide: 2 }),
    media: instant,
    assert: async (rendered) => {
      calls.length = 0;
      await shows(rendered, 3);
      controlsOf(rendered).previous.click();
      await shows(rendered, 2);
      expect(calls).toEqual(["previous"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.names",
    says: "a name given in nextControlProps or previousControlProps replaces the control's own",
    about: "prop nextControlProps",
    fixture: carousel({
      nextControlProps: { "aria-label": "Next photo" },
      previousControlProps: { "aria-label": "Previous photo" },
    }),
    assert: (rendered) => {
      const { previous, next } = controlsOf(rendered);
      expect([previous.ariaLabel, next.ariaLabel]).toEqual(["Previous photo", "Next photo"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.given-handler",
    says: "an onClick given to a control runs before the slide moves, and one that prevents the default keeps the slide",
    about: "prop previousControlProps",
    fixture: carousel({
      ...handlers,
      initialSlide: 1,
      nextControlProps: { onClick: recorded("the app's own") },
      previousControlProps: { onClick: (event) => event.preventDefault() },
    }),
    media: instant,
    assert: async (rendered) => {
      calls.length = 0;
      const { previous, next } = controlsOf(rendered);
      await shows(rendered, 2);
      previous.click();
      expect(calls).toEqual([]);
      next.click();
      await shows(rendered, 3);
      expect(calls).toEqual(["the app's own", "next"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.given-class",
    says: "a class given to a control joins the control's own classes",
    about: "prop nextControlProps",
    fixture: carousel({ nextControlProps: { class: "own" } }),
    assert: (rendered) => {
      const { previous, next } = controlsOf(rendered);
      const [...plain] = previous.classList;
      expect([...next.classList]).toEqual(expect.arrayContaining([...plain, "own"]));
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.icons",
    says: "nextControlIcon and previousControlIcon replace the chevron of their control",
    about: "prop nextControlIcon",
    fixture: carousel({ nextControlIcon: "after", previousControlIcon: "before" }),
    assert: (rendered) => {
      const { previous, next } = controlsOf(rendered);
      expect([previous.textContent, next.textContent]).toEqual(["before", "after"]);
      expect(rendered.container.querySelector("svg")).toBeNull();
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.previous-icon",
    says: "previousControlIcon alone leaves the chevron in the next control",
    about: "prop previousControlIcon",
    fixture: carousel({ previousControlIcon: "before" }),
    assert: (rendered) => {
      const { previous, next } = controlsOf(rendered);
      expect(previous.querySelector("svg")).toBeNull();
      expect(next.querySelector("svg")).not.toBeNull();
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.chevron",
    says: "each chevron points to the slide its control shows, left and right, turned round where text runs from right to left, and up and down in a vertical carousel",
    about: "part control",
    fixture: carousel(),
    assert: (rendered) => {
      const turns = () => {
        const { previous, next } = controlsOf(rendered);
        return [previous, next].map((control) => computed(control, "--carousel-chevron-turn"));
      };
      expect(turns(), "left to right").toEqual(["90deg", "-90deg"]);
      rendered.update({ dir: "rtl" });
      expect(turns(), "right to left").toEqual(["-90deg", "90deg"]);
      rendered.update({ orientation: "vertical" });
      expect(turns(), "vertical, right to left").toEqual(["180deg", "0deg"]);
      rendered.update({ dir: "ltr" });
      expect(turns(), "vertical").toEqual(["180deg", "0deg"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.control-size.value",
    says: "controlSize sets the width and height of both controls, 36px by default",
    about: "prop controlSize",
    fixture: carousel(),
    assert: (rendered) => {
      const sizes = () => {
        const { width, height } = controlsOf(rendered).next.getBoundingClientRect();
        return [width, height];
      };
      expect(computed(rendered.root, "--carousel-control-size")).toBe(pixelsInRem(36));
      expect(sizes()).toEqual([36, 36]);
      rendered.update({ controlSize: 40 });
      expect(sizes()).toEqual([40, 40]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.offset",
    says: "controlsOffset sets how far each control sits from its edge, by a spacing step or a length",
    about: "prop controlsOffset",
    fixture: carousel(),
    assert: (rendered) => {
      const offsets = () => {
        const { left, right } = rendered.root.getBoundingClientRect();
        const { previous, next } = controlsOf(rendered);
        return [
          previous.getBoundingClientRect().left - left,
          right - next.getBoundingClientRect().right,
        ];
      };
      const [previous, next] = offsets();
      expect(previous).toBeGreaterThan(0);
      expect(next).toBe(previous);
      rendered.update({ controlsOffset: 30 });
      expect(offsets()).toEqual([30, 30]);
    },
    status: "holds",
  },
  {
    id: "Carousel.controls.offset-variable",
    says: "controlsOffset writes --carousel-controls-offset on the root",
    about: "variable --carousel-controls-offset",
    fixture: carousel({ controlsOffset: 24 }),
    assert: ({ root }) => {
      expect(computed(root, "--carousel-controls-offset")).toBe(pixelsInRem(24));
    },
    status: "holds",
  },
  {
    id: "Carousel.control-size.variable",
    says: "controlSize writes --carousel-control-size on the root",
    about: "variable --carousel-control-size",
    fixture: carousel({ controlSize: 40 }),
    assert: ({ root }) => {
      expect(computed(root, "--carousel-control-size")).toBe(pixelsInRem(40));
    },
    status: "holds",
  },
];

const indicatorEntries: CarouselEntry[] = [
  {
    id: "Carousel.indicators.off",
    says: "there are no indicators unless withIndicators asks for them",
    about: "prop withIndicators",
    fixture: carousel(),
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(rendered.parts()).not.toContain("indicators");
      rendered.update({ withIndicators: true });
      await vi.waitFor(() => expect(rendered.all({ part: "indicator" })).toHaveLength(3));
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.press",
    says: "pressing an indicator shows its slide, and the indicator of the slide that shows has data-active and aria-current=true",
    about: "part indicator",
    fixture: carousel({ withIndicators: true }),
    media: instant,
    assert: async (rendered) => {
      const indicators = () => rendered.all({ part: "indicator" });
      await vi.waitFor(() => expect(indicators()).toHaveLength(3));
      indicators()[2]?.click();
      await shows(rendered, 3);
      expect(indicators().map((each) => each.hasAttribute("data-active"))).toEqual([
        false,
        false,
        true,
      ]);
      expect(indicators().map((each) => each.getAttribute("aria-current"))).toEqual([
        null,
        null,
        "true",
      ]);
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.role",
    says: "the indicators are buttons of a group named Slides, each a tab stop, and no tabs, and a vertical carousel gives the group no orientation, which axe refuses on it",
    about: "part indicators",
    fixture: carousel({ withIndicators: true, orientation: "vertical", height: 200 }),
    assert: async ({ all, axe }) => {
      const indicators = () => all({ part: "indicator" });
      await vi.waitFor(() => expect(indicators()).toHaveLength(3));
      const [group] = all({ part: "indicators" });
      expect([group?.role, group?.ariaLabel]).toEqual(["group", "Slides"]);
      for (const indicator of indicators()) {
        expect([indicator.localName, indicator.getAttribute("role")]).toEqual(["button", null]);
        expect(indicator.hasAttribute("aria-selected")).toBe(false);
        expect(indicator.tabIndex).toBe(0);
      }
      expect(await axe()).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.orientation",
    says: "on an indicator the arrow keys go the way of the slides: up and down when the slides do, and left and right when they do not",
    about: "part indicators",
    fixture: carousel({ withIndicators: true, orientation: "vertical", height: 200 }),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1);
      const press = (key: string) =>
        rendered
          .all({ part: "indicator" })
          .find((indicator) => indicator.ariaCurrent === "true")
          ?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
      press("ArrowDown");
      await shows(rendered, 2);
      rendered.update({ orientation: "horizontal" });
      press("ArrowRight");
      await shows(rendered, 3);
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.app-role",
    says: "a role that takes arrow keys, given to the group of indicators, leaves an indicator its arrow keys",
    about: "part indicators",
    fixture: carousel({ withIndicators: true, attributes: { indicators: { role: "toolbar" } } }),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(rendered.all({ part: "indicators" })[0]?.role).toBe("toolbar");
      rendered
        .all({ part: "indicator" })[0]
        ?.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
        );
      await shows(rendered, 2);
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.props",
    says: "getIndicatorProps gives props to the indicator of each index, counted from 0, over its own name",
    about: "prop getIndicatorProps",
    fixture: carousel({
      withIndicators: true,
      getIndicatorProps: (index) => ({ "data-place": index, "aria-label": `Photo ${index + 1}` }),
    }),
    assert: async ({ all }) => {
      const indicators = () => all({ part: "indicator" });
      await vi.waitFor(() => expect(indicators()).toHaveLength(3));
      expect(indicators().map((each) => each.dataset.place)).toEqual(["0", "1", "2"]);
      expect(indicators().map((each) => each.ariaLabel)).toEqual(["Photo 1", "Photo 2", "Photo 3"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.indicators.target",
    says: "an indicator can be pressed over a square of 24px that no other indicator covers, though its dot is smaller",
    about: "part indicators",
    fixture: carousel({ withIndicators: true, height: 100 }),
    media: instant,
    assert: async ({ all }) => {
      await vi.waitFor(() => expect(all({ part: "indicator" })).toHaveLength(3));
      const corners = [-11, 11].flatMap((x) => [-11, 11].map((y) => ({ x, y })));
      for (const indicator of all({ part: "indicator" })) {
        const { left, top, width, height } = indicator.getBoundingClientRect();
        const pressed = corners.map(({ x, y }) =>
          document.elementFromPoint(left + width / 2 + x, top + height / 2 + y),
        );
        expect(pressed).toEqual([indicator, indicator, indicator, indicator]);
      }
    },
    status: "holds",
  },
  ...([14, 22, 26, 40] as const).flatMap((count) =>
    (["horizontal", "vertical"] as const).map((orientation): CarouselEntry => ({
      id: `Carousel.indicators.many.${count}.${orientation}`,
      says: `${count} indicators of a ${orientation} carousel of 320 by 100px stay in one line inside it, in sight, and each is pressed at its centre and near both ends, and none outside the carousel`,
      about: "part indicators",
      fixture: carousel(
        {
          withIndicators: true,
          orientation,
          height: orientation === "vertical" ? 320 : 100,
          style: { width: orientation === "vertical" ? "100px" : "320px" },
        },
        count,
      ),
      media: instant,
      assert: async ({ root, all }) => {
        await vi.waitFor(() => expect(all({ part: "indicator" })).toHaveLength(count));
        const outside = root.getBoundingClientRect();
        const dots = all({ part: "indicator" });
        const boxes = dots.map((dot) => dot.getBoundingClientRect());
        const across = orientation === "vertical" ? "left" : "top";
        expect(new Set(boxes.map((box) => box[across])).size).toBe(1);
        for (const [index, { left, top, right, bottom, width, height }] of boxes.entries()) {
          expect(Math.min(width, height)).toBeGreaterThanOrEqual(4);
          expect(left).toBeGreaterThanOrEqual(outside.left);
          expect(top).toBeGreaterThanOrEqual(outside.top);
          expect(right).toBeLessThanOrEqual(outside.right);
          expect(bottom).toBeLessThanOrEqual(outside.bottom);
          const beside =
            orientation === "vertical"
              ? [outside.top - 2, outside.bottom + 2].map((y) => [left + width / 2, y] as const)
              : [outside.left - 2, outside.right + 2].map((x) => [x, top + height / 2] as const);
          for (const [x, y] of beside) {
            expect(dots).not.toContain(document.elementFromPoint(x, y));
          }
          for (const share of [0.15, 0.5, 0.85]) {
            const [x, y] = orientation === "vertical" ? [0.5, share] : [share, 0.5];
            const pressed = document.elementFromPoint(left + width * x, top + height * y);
            expect(pressed).toBe(dots[index]);
          }
        }
      },
      status: "holds",
    })),
  ),
  {
    id: "Carousel.indicators.count",
    says: "slidesToScroll in options gives one indicator to each step, and the count follows it",
    about: "prop options",
    fixture: carousel(
      { withIndicators: true, slideSize: "50%", options: { slidesToScroll: 2 } },
      6,
    ),
    assert: async ({ all, update }) => {
      await vi.waitFor(() => expect(all({ part: "indicator" })).toHaveLength(3));
      update({ options: { slidesToScroll: 1, align: "start" } });
      await vi.waitFor(() => expect(all({ part: "indicator" })).toHaveLength(5));
    },
    status: "holds",
  },
];

const slideEntries: CarouselEntry[] = [
  {
    id: "Carousel.children.slides",
    says: "it renders its slides in order inside the container",
    about: "prop children",
    fixture: carousel(),
    assert: ({ at }) => {
      expect([...at({ part: "container" }).children].map((slide) => slide.textContent)).toEqual([
        "Slide 0",
        "Slide 1",
        "Slide 2",
      ]);
    },
    status: "holds",
  },
  {
    id: "Carousel.slide.classes",
    says: "classes, styles and attributes for slide reach each slide",
    about: "part slide",
    fixture: carousel({
      classes: { slide: "own" },
      styles: { slide: { color: "rgb(1, 2, 3)" } },
      attributes: { slide: { "data-own": "" } },
    }),
    assert: ({ all }) => {
      const slides = all({ of: "CarouselSlide", part: "root" });
      expect(slides).toHaveLength(3);
      for (const slide of slides) {
        expect(slide.matches(".own[data-own]")).toBe(true);
        expect(computed(slide, "color")).toBe("rgb(1, 2, 3)");
      }
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-size.value",
    says: "slideSize sets the width of a slide, the whole carousel by default, as a share of it, a length or a number of pixels",
    about: "prop slideSize",
    fixture: carousel(),
    assert: (rendered) => {
      expect(slideWidth(rendered)).toBe(400);
      rendered.update({ slideSize: "25%" });
      expect(slideWidth(rendered)).toBeCloseTo(100, 1);
      rendered.update({ slideSize: 150 });
      expect(slideWidth(rendered)).toBeCloseTo(150, 1);
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-size.content",
    says: "a slide smaller than what it holds grows to hold it, in either orientation, unless it clips it",
    about: "part slide",
    fixture: fixture("Carousel", { ...still, slideSize: 50 }, [
      fixture("CarouselSlide", {}, [fixture("Box", { w: 90, h: 80 }, "One")]),
      fixture("CarouselSlide", { style: { overflow: "hidden" } }, [
        fixture("Box", { w: 90, h: 80 }),
      ]),
    ]),
    assert: ({ all, update }) => {
      const sizes = (side: "width" | "height") =>
        all({ of: "CarouselSlide", part: "root" }).map((slide) =>
          Math.round(slide.getBoundingClientRect()[side]),
        );
      expect(sizes("width"), "horizontal").toEqual([90, 50]);
      update({ orientation: "vertical" });
      expect(sizes("height"), "vertical").toEqual([80, 50]);
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-size.responsive",
    says: "slideSize by breakpoint takes the value of the widest breakpoint the page reaches",
    about: "variable --carousel-slide-size",
    fixture: carousel({ slideSize: { base: "100%", sm: "50%", lg: "25%" } }),
    assert: async (rendered) => {
      await rendered.atWidth(600, () => expect(slideWidth(rendered)).toBeCloseTo(400, 1));
      await rendered.atWidth(800, () => expect(slideWidth(rendered)).toBeCloseTo(200, 1));
      await rendered.atWidth(1300, () => expect(slideWidth(rendered)).toBeCloseTo(100, 1));
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-gap.value",
    says: "slideGap sets the space between slides, none by default, by a spacing step or a length",
    about: "prop slideGap",
    fixture: carousel({ slideSize: "50%" }),
    assert: (rendered) => {
      expect(gapOf(rendered)).toBeCloseTo(0, 1);
      rendered.update({ slideGap: 20 });
      expect(gapOf(rendered)).toBeCloseTo(20, 1);
      rendered.update({ slideGap: "sm" });
      const small = gapOf(rendered);
      rendered.update({ slideGap: "xl" });
      expect(gapOf(rendered)).toBeGreaterThan(small);
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-gap.responsive",
    says: "slideGap by breakpoint takes the value of the widest breakpoint the page reaches",
    about: "variable --carousel-slide-gap",
    fixture: carousel({ slideSize: "50%", slideGap: { base: 10, sm: 20 } }),
    assert: async (rendered) => {
      await rendered.atWidth(600, () => expect(gapOf(rendered)).toBeCloseTo(10, 1));
      await rendered.atWidth(800, () => expect(gapOf(rendered)).toBeCloseTo(20, 1));
    },
    status: "holds",
  },
  {
    id: "Carousel.slide-gap.theme-breakpoints",
    says: "slideGap by breakpoint takes the widths and the names of the theme's breakpoints",
    about: "prop slideGap",
    fixture: {
      ...unbuilt(
        "Carousel",
        { ...still, slideSize: "50%", slideGap: { base: 10, md: 20, tablet: 30 } },
        slidesOf(3),
      ),
      provider: { props: { theme: { breakpoints: { md: "500px", tablet: "35em" } } } },
    },
    assert: async (rendered) => {
      await rendered.atWidth(499, () => expect(gapOf(rendered)).toBeCloseTo(10, 1));
      await rendered.atWidth(500, () => expect(gapOf(rendered)).toBeCloseTo(20, 1));
      await rendered.atWidth(560, () => expect(gapOf(rendered)).toBeCloseTo(30, 1));
    },
    status: "holds",
  },
  {
    id: "Carousel.type.container",
    says: 'type="container" reads slideSize and slideGap by the width of the carousel, whatever the width of the page, with its breakpoints in any order',
    about: "prop type",
    fixture: carousel({
      type: "container",
      slideSize: { "500px": "25%", base: "100%", "300px": "50%" },
      slideGap: { base: 0, "300px": 10 },
      includeGapInSize: false,
    }),
    assert: async (rendered) => {
      expect(rendered.at({ part: "viewport" }).dataset.type).toBe("container");
      expect(slideWidth(rendered), "at 400px").toBeCloseTo(200, 1);
      expect(gapOf(rendered), "at 400px").toBeCloseTo(10, 1);
      rendered.update({ style: { width: "600px" } });
      expect(slideWidth(rendered), "at 600px").toBeCloseTo(150, 1);
      rendered.update({ style: { width: "200px" } });
      expect(slideWidth(rendered), "at 200px").toBeCloseTo(200, 1);
      expect(gapOf(rendered), "at 200px").toBeCloseTo(0, 1);
    },
    status: "holds",
  },
  {
    id: "Carousel.include-gap.on",
    says: "includeGapInSize takes the gap out of the size, so that two slides of 50% fill the carousel, and includeGapInSize={false} adds it",
    about: "prop includeGapInSize",
    fixture: carousel({ slideSize: "50%", slideGap: 20 }),
    assert: (rendered) => {
      const { root, update } = rendered;
      expect(root.hasAttribute("data-include-gap-in-size")).toBe(true);
      expect(slideWidth(rendered)).toBeCloseTo(190, 1);
      update({ includeGapInSize: false });
      expect(root.hasAttribute("data-include-gap-in-size")).toBe(false);
      expect(slideWidth(rendered)).toBeCloseTo(200, 1);
    },
    status: "holds",
  },
  {
    id: "Carousel.slides.whole-pixels",
    says: "where text runs from right to left a slide is a whole number of pixels wide, so that the slides come to rest",
    about: "part container",
    fixture: carousel({ dir: "rtl", slideSize: "33.333%" }),
    assert: (rendered) => {
      expect(slideWidth(rendered)).toBe(133);
      rendered.update({ dir: "ltr" });
      expect(slideWidth(rendered)).toBeCloseTo(133.33, 1);
    },
    status: "holds",
  },
  {
    id: "Carousel.slides.out-of-view",
    says: "a slide out of view is inert and hidden from assistive technology, and the slide that shows is not",
    about: "part slide",
    fixture: carousel(),
    media: instant,
    assert: async (rendered) => {
      const inert = () =>
        rendered.all({ of: "CarouselSlide", part: "root" }).map((slide) => slide.inert);
      await vi.waitFor(() => expect(inert()).toEqual([false, true, true]));
      controlsOf(rendered).next.click();
      await vi.waitFor(() => expect(inert()).toEqual([true, false, true]));
    },
    status: "holds",
  },
  {
    id: "Carousel.orientation.vertical",
    says: 'orientation="vertical" stacks the slides in a box of the given height, with slideSize their height and the carousel their width, and each part says so by data-orientation',
    about: "prop orientation",
    fixture: carousel({ withIndicators: true }),
    assert: async (rendered) => {
      const { all, at, root, update } = rendered;
      const says = (value: string) => {
        for (const part of ["controls", "control", "viewport", "container", "indicators"]) {
          expect(at({ part }).dataset.orientation, part).toBe(value);
        }
        expect(root.dataset.orientation, "root").toBe(value);
      };
      says("horizontal");
      expect(computed(at({ part: "container" }), "flex-direction")).toBe("row");
      update({ orientation: "vertical" });
      says("vertical");
      expect(computed(at({ part: "container" }), "flex-direction")).toBe("column");
      const tops = all({ of: "CarouselSlide", part: "root" }).map(
        (slide) => slide.getBoundingClientRect().top,
      );
      expect((tops[1] ?? 0) - (tops[0] ?? 0)).toBe(120);
      update({ slideSize: "50%" });
      const slide = at({ of: "CarouselSlide", part: "root" }).getBoundingClientRect();
      const { width } = at({ part: "container" }).getBoundingClientRect();
      expect([slide.width, Math.round(slide.height)]).toEqual([width, 60]);
    },
    status: "holds",
  },
  {
    id: "Carousel.height.value",
    says: "height sets the height of the viewport",
    about: "prop height",
    fixture: carousel({ height: 200 }),
    assert: ({ at, update }) => {
      expect(at({ part: "viewport" }).getBoundingClientRect().height).toBe(200);
      update({ height: "10rem" });
      expect(at({ part: "viewport" }).getBoundingClientRect().height).toBe(160);
    },
    status: "holds",
  },
  {
    id: "Carousel.height.variable",
    says: "height writes --carousel-height on the root",
    about: "variable --carousel-height",
    fixture: carousel({ height: 200 }),
    assert: ({ root }) => {
      expect(computed(root, "--carousel-height")).toBe(pixelsInRem(200));
    },
    status: "holds",
  },
  {
    id: "Carousel.statics.members",
    says: "Carousel.Slide is the component CarouselSlide",
    about: "export CarouselSlide",
    fixture: carousel(),
    assert: ({ exports }) => {
      expect(Reflect.get(Object(exports.Carousel), "Slide")).toBe(exports.CarouselSlide);
    },
    status: "holds",
  },
];

type Api = Parameters<NonNullable<PropsOf<"Carousel">["getApi"]>>[0];

const held: { api: Api | undefined } = { api: undefined };

const theApi = () => {
  if (held.api === undefined) throw new Error("getApi gave nothing.");
  return held.api;
};

const getApi = (api: Api) => {
  held.api = api;
};

const moveEntries: CarouselEntry[] = [
  {
    id: "Carousel.initial-slide.value",
    says: "initialSlide, counted from 0, is the slide that shows first",
    about: "prop initialSlide",
    fixture: carousel({ initialSlide: 2 }),
    media: instant,
    assert: (rendered) => shows(rendered, 3),
    status: "holds",
  },
  {
    id: "Carousel.change.start",
    says: "onSlideChange is not called for the slide that shows first",
    about: "prop onSlideChange",
    fixture: carousel({ initialSlide: 2, onSlideChange: recorded("change") }),
    media: instant,
    assert: async (rendered) => {
      calls.length = 0;
      await shows(rendered, 3);
      controlsOf(rendered).previous.click();
      await shows(rendered, 2);
      expect(calls).toEqual(["change"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.viewport.scrolls",
    says: "the viewport scrolls its slides natively, and Tab reaches it so that the keyboard can scroll it",
    about: "part viewport",
    fixture: carousel(),
    assert: async (rendered) => {
      await shows(rendered, 1);
      const viewport = rendered.at({ part: "viewport" });
      expect(computed(viewport, "overflow-x")).toBe("auto");
      expect(viewport.tabIndex).toBe(0);
    },
    status: "holds",
  },
  {
    id: "Carousel.loop.too-few",
    says: "with too few slides to fill both sides, loop still leads from the last slide to the first, and the slides scroll back to it",
    about: "prop options",
    fixture: carousel({ options: { loop: true } }, 2),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1, 2);
      const { next } = controlsOf(rendered);
      next.click();
      await shows(rendered, 2, 2);
      next.click();
      await shows(rendered, 1, 2);
    },
    status: "holds",
  },
  {
    id: "Carousel.keys.focus-follows",
    says: "an arrow key pressed in a slide shows the next slide and moves focus to it, since the slide it leaves can no longer hold focus",
    about: "prop withKeyboardEvents",
    fixture: carousel(),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1);
      const [first, second] = rendered.all({ of: "CarouselSlide", part: "root" });
      if (first === undefined) throw new Error("It has no slide.");
      first.tabIndex = -1;
      first.focus();
      first.dispatchEvent(
        new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }),
      );
      await shows(rendered, 2);
      expect(document.activeElement).toBe(second);
    },
    status: "holds",
  },
  {
    id: "Carousel.change.index",
    says: "onSlideChange gets the index, counted from 0, of each slide that comes to show, once each",
    about: "prop onSlideChange",
    fixture: carousel({
      withIndicators: true,
      onSlideChange: (index) => {
        calls.push(String(index));
      },
    }),
    media: instant,
    assert: async (rendered) => {
      calls.length = 0;
      await shows(rendered, 1);
      controlsOf(rendered).next.click();
      await shows(rendered, 2);
      rendered.all({ part: "indicator" })[0]?.click();
      await shows(rendered, 1);
      controlsOf(rendered).previous.click();
      expect(calls).toEqual(["1", "0"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.api.moves",
    says: "getApi gives functions that move the carousel and say where it is",
    about: "prop getApi",
    fixture: carousel({ getApi }),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1);
      const api = theApi();
      expect([api.canScrollPrev(), api.canScrollNext()]).toEqual([false, true]);
      expect(api.scrollSnapCount()).toBe(3);
      const selected: number[] = [];
      const stop = api.on("select", () => selected.push(api.selectedScrollSnap()));
      api.scrollNext();
      api.scrollTo(2);
      await shows(rendered, 3);
      expect(selected).toEqual([1, 2]);
      expect(api.scrollProgress()).toBe(1);
      expect([api.canScrollPrev(), api.canScrollNext()]).toEqual([true, false]);
      stop();
      api.scrollPrev();
      await shows(rendered, 2);
      expect(selected).toEqual([1, 2]);
    },
    status: "holds",
  },
  {
    id: "Carousel.loop.goes-round",
    says: "loop in options leads from the last slide to the first and from the first to the last, with both controls on",
    about: "prop options",
    fixture: carousel({ options: { loop: true } }, 5),
    media: instant,
    assert: async (rendered) => {
      const { previous, next } = controlsOf(rendered);
      await shows(rendered, 1, 5);
      previous.click();
      await shows(rendered, 5, 5);
      expect([previous.ariaDisabled, next.ariaDisabled]).toEqual(["false", "false"]);
      next.click();
      await shows(rendered, 1, 5);
    },
    status: "holds",
  },
  {
    id: "Carousel.align.value",
    says: "align in options rests a narrow slide in the middle of the carousel, or at its start",
    about: "prop options",
    fixture: carousel({ slideSize: "50%", initialSlide: 2 }, 5),
    media: instant,
    assert: async (rendered) => {
      const left = () => {
        const slide = rendered.all({ of: "CarouselSlide", part: "root" })[2];
        const viewport = rendered.at({ part: "viewport" });
        return (slide?.getBoundingClientRect().left ?? 0) - viewport.getBoundingClientRect().left;
      };
      await vi.waitFor(() => expect(left()).toBeCloseTo(100, 0));
      rendered.update({ options: { align: "start" } });
      await vi.waitFor(() => expect(left()).toBeCloseTo(0, 0));
    },
    status: "holds",
  },
  {
    id: "Carousel.options.changed",
    says: "a changed option keeps the slide that shows",
    about: "prop options",
    fixture: carousel({ initialSlide: 1 }),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 2);
      controlsOf(rendered).next.click();
      await shows(rendered, 3);
      rendered.update({ options: { align: "start" } });
      await shows(rendered, 3);
    },
    status: "holds",
  },
  {
    id: "Carousel.keys.off",
    says: "withKeyboardEvents={false} leaves an arrow key to the page, and the slides stay",
    about: "prop withKeyboardEvents",
    fixture: carousel(),
    media: instant,
    assert: async (rendered) => {
      const { next } = controlsOf(rendered);
      const press = () => {
        const event = new KeyboardEvent("keydown", {
          key: "ArrowRight",
          bubbles: true,
          cancelable: true,
        });
        next.dispatchEvent(event);
        return event.defaultPrevented;
      };
      await shows(rendered, 1);
      expect(press(), "with the keys on").toBe(true);
      await shows(rendered, 2);
      rendered.update({ withKeyboardEvents: false });
      expect(press(), "with the keys off").toBe(false);
      expect(statusOf(rendered)).toBe("Slide 2 of 3");
    },
    status: "holds",
  },
  {
    id: "Carousel.status.live",
    says: "a polite live region says which slide shows and of how many, and is empty with no slides",
    about: "part root",
    fixture: carousel({}, 0),
    assert: async (rendered) => {
      const status = rendered.container.querySelector('[role="status"]');
      expect(status?.getAttribute("aria-live")).toBe("polite");
      expect(status?.getAttribute("aria-atomic")).toBe("true");
      expect(status?.textContent).toBe("");
    },
    status: "holds",
  },
  {
    id: "Carousel.axe.none",
    says: "it has no accessibility violation, with controls and indicators",
    about: "part viewport",
    fixture: carousel({ withIndicators: true }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(await rendered.axe()).toEqual([]);
    },
    status: "holds",
  },
  {
    id: "Carousel.root.region",
    says: "the root is a region with the role description carousel, and takes the name, the id, the class and the ref it is given",
    about: "part root",
    fixture: carousel({ id: "photos", class: "own" }),
    assert: ({ root }) => {
      expect([root.localName, root.role, root.ariaRoleDescription]).toEqual([
        "div",
        "region",
        "carousel",
      ]);
      expect([root.id, root.ariaLabel, root.classList.contains("own")]).toEqual([
        "photos",
        "Photos",
        true,
      ]);
    },
    status: "holds",
  },
];

const playControl = (rendered: Rendered) => {
  const [control] = rendered.all({ part: "playControl" });
  if (control === undefined) throw new Error("It has no play control.");
  return control;
};

const pressASlide = (rendered: Rendered, type: "pointerdown" | "pointerup") => {
  const slide = rendered.container.querySelector('[role="group"]');
  if (slide === null) throw new Error("It has no slide.");
  slide.dispatchEvent(new PointerEvent(type, { bubbles: true, button: 0 }));
};

const autoplayEntries: CarouselEntry[] = [
  {
    id: "Carousel.autoplay.moves",
    says: "autoplay moves the slides on after each delay, from the last to the first too, and speaks none of them",
    about: "prop autoplay",
    fixture: carousel({
      autoplay: { delay: 200 },
      onSlideChange: (index) => calls.push(String(index)),
    }),
    assert: async (rendered) => {
      calls.length = 0;
      const aMouseLeaves = new PointerEvent("pointerleave", { pointerType: "mouse" });
      await vi.waitFor(() => {
        rendered.root.dispatchEvent(aMouseLeaves);
        expect(calls.slice(0, 3)).toEqual(["1", "2", "0"]);
      }, 4000);
      expect(rendered.container.querySelector('[role="status"]')?.ariaLive).toBe("off");
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.off",
    says: "without autoplay there is no control that starts the slides, and play in getApi starts nothing",
    about: "prop autoplay",
    fixture: carousel({ getApi }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(rendered.all({ part: "playControl" })).toEqual([]);
      theApi().play();
      expect(theApi().isPlaying()).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.control",
    says: "the play control comes first in the tab order, and its name says what a press does",
    about: "part playControl",
    fixture: carousel({ autoplay: true }),
    assert: async (rendered) => {
      const control = playControl(rendered);
      expect(rendered.root.querySelector("button")).toBe(control);
      expect(control.ariaLabel).toBe("Stop automatic slide show");
      control.click();
      await vi.waitFor(() => expect(control.ariaLabel).toBe("Start automatic slide show"));
      expect(rendered.container.querySelector('[role="status"]')?.ariaLive).toBe("polite");
      control.click();
      await vi.waitFor(() => expect(control.ariaLabel).toBe("Stop automatic slide show"));
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.reduced-motion",
    says: "with reduced motion the slides start stopped, and the play control starts them",
    about: "prop autoplay",
    fixture: carousel({ autoplay: true, getApi }),
    media: instant,
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(theApi().isPlaying()).toBe(false);
      playControl(rendered).click();
      expect(theApi().isPlaying()).toBe(true);
      theApi().stop();
      expect(theApi().isPlaying()).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.play-on-init",
    says: "playOnInit false leaves the slides still until the play control or play starts them",
    about: "prop autoplay",
    fixture: carousel({ autoplay: { playOnInit: false }, getApi }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(theApi().isPlaying()).toBe(false);
      playControl(rendered).click();
      expect(theApi().isPlaying()).toBe(true);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.controls",
    says: "a press of Next or of an indicator shows its slide and leaves the slides moving",
    about: "prop autoplay",
    fixture: carousel({ autoplay: true, withIndicators: true, getApi }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      const { next } = controlsOf(rendered);
      next.click();
      await shows(rendered, 2);
      rendered.all({ part: "indicator" })[2]?.click();
      await shows(rendered, 3);
      expect(theApi().isPlaying()).toBe(true);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.interaction",
    says: "a press of a slide stops the slides for good",
    about: "prop autoplay",
    fixture: carousel({ autoplay: true, getApi }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      pressASlide(rendered, "pointerdown");
      pressASlide(rendered, "pointerup");
      expect(theApi().isPlaying()).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.interaction-off",
    says: "with stopOnInteraction false the slides stand still while a slide is pressed, and move again after it",
    about: "prop autoplay",
    fixture: carousel({ autoplay: { stopOnInteraction: false }, getApi }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      pressASlide(rendered, "pointerdown");
      expect(theApi().isPlaying()).toBe(false);
      pressASlide(rendered, "pointerup");
      expect(theApi().isPlaying()).toBe(true);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.last-snap",
    says: "with stopOnLastSnap the slides stop at the last one, and the last slide shows",
    about: "prop autoplay",
    fixture: carousel({ autoplay: { delay: 200, stopOnLastSnap: true }, getApi }),
    assert: async (rendered) => {
      const aMouseLeaves = new PointerEvent("pointerleave", { pointerType: "mouse" });
      await vi.waitFor(() => {
        rendered.root.dispatchEvent(aMouseLeaves);
        expect(statusOf(rendered)).toBe("Slide 3 of 3");
      }, 4000);
      expect(theApi().isPlaying()).toBe(false);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.jump",
    says: "with jump autoplay shows each slide at once, without a scroll to it",
    about: "prop autoplay",
    fixture: carousel({
      autoplay: { delay: 200, jump: true },
      getApi: (api) => {
        getApi(api);
        api.on("autoplay:select", () => calls.push(String(api.scrollProgress())));
      },
    }),
    assert: async (rendered) => {
      calls.length = 0;
      const aMouseLeaves = new PointerEvent("pointerleave", { pointerType: "mouse" });
      await vi.waitFor(() => {
        rendered.root.dispatchEvent(aMouseLeaves);
        expect(calls.slice(0, 3)).toEqual(["0.5", "1", "0"]);
      }, 4000);
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.props",
    says: "getPlayControlProps gives props to the play control, and is told whether the slides move",
    about: "prop getPlayControlProps",
    fixture: carousel({
      autoplay: true,
      getPlayControlProps: (isPlaying) => ({ "aria-label": isPlaying ? "Pause" : "Play" }),
    }),
    assert: async (rendered) => {
      expect(playControl(rendered).ariaLabel).toBe("Pause");
      playControl(rendered).click();
      await vi.waitFor(() => expect(playControl(rendered).ariaLabel).toBe("Play"));
    },
    status: "holds",
  },
  {
    id: "Carousel.autoplay.axe",
    says: "it has no accessibility violation while the slides move by themselves",
    about: "part playControl",
    fixture: carousel({ autoplay: true, withIndicators: true }),
    assert: async (rendered) => {
      await shows(rendered, 1);
      expect(await rendered.axe()).toEqual([]);
    },
    status: "holds",
  },
];

export const carouselSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Carousel", reference, fixture: untyped, statuses }).map(
      onceMeasured,
    ),
    ...rootPromises<typeof reference>("Carousel", untyped),
    ...controlEntries,
    ...indicatorEntries,
    ...slideEntries,
    ...moveEntries,
    ...autoplayEntries,
    ...(carouselSlideEntries as readonly CarouselEntry[]),
  ],
};
