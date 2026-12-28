import { expect } from "vite-plus/test";
import { fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, Props, Reference, Rendered } from "#/spec/format.ts";
import { layoutStatuses } from "#/spec/shared.ts";
import { type MemberEntry, memberSuite } from "#/spec/system-props.ts";

const member = "CarouselSlide";

const reference = {
  props: [],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
  stateFromTheSdk: true,
} as const satisfies Reference;

const {
  "mod over the component's data attributes": _behaviourWrites,
  renderRoot: _polymorphic,
  vars: _noVariable,
  "static varsResolver": _noResolver,
  ...statuses
} = { ...layoutStatuses, "static classes": "holds" } as const;

const inACarousel = (props: Props) =>
  unbuilt("Carousel", { "aria-label": "Photos" }, [unbuilt(member, props, "One")]);

function onTheSlide(rendered: Rendered): Rendered {
  return {
    ...rendered,
    root: rendered.at({ of: member, part: "root" }),
    at: ({ of = member, part }) => rendered.at({ of, part }),
    all: ({ of = member, part }) => rendered.all({ of, part }),
    parts: (of = member) => rendered.parts(of),
    classOf: ({ of = member, part }) => rendered.classOf({ of, part }),
    update: (props) => rendered.update(props, 1),
  };
}

const suite: readonly MemberEntry[] = memberSuite({
  component: member,
  reference,
  fixture: inACarousel,
  statuses,
  id: (area) => `Carousel.slide.${area.replace(".", "-")}`,
}).map((entry) => ({
  ...entry,
  assert: (rendered: Rendered) => entry.assert(onTheSlide(rendered)),
}));

const rendersOne = "Carousel.slide.statics-extend-with-props";

export const carouselSlideEntries: readonly FunctionEntry[] = [
  ...suite.filter(({ id }) => id !== rendersOne),
  {
    id: "Carousel.slide.group",
    says: "CarouselSlide: each slide is a group with the role description slide, the name Carousel slide and the carousel's orientation, and a name it is given replaces that",
    about: "every part",
    fixture: fixture("Carousel", { "aria-label": "Photos", orientation: "vertical", height: 200 }, [
      fixture(member, {}, "One"),
      fixture(member, { "aria-label": "The garden" }, "Two"),
    ]),
    assert: async ({ all }) => {
      const slides = all({ of: member, part: "root" });
      expect(slides.map((slide) => slide.role)).toEqual(["group", "group"]);
      expect(slides.map((slide) => slide.ariaRoleDescription)).toEqual(["slide", "slide"]);
      expect(slides.map((slide) => slide.dataset.orientation)).toEqual(["vertical", "vertical"]);
      expect(slides.map((slide) => slide.ariaLabel)).toEqual(["Carousel slide", "The garden"]);
    },
    status: "holds",
  },
  {
    id: "Carousel.slide.outside",
    says: "CarouselSlide: outside a Carousel it throws, and names the component it needs",
    about: "every part",
    fixture: fixture("Carousel", { "aria-label": "Photos" }),
    assert: ({ beside }) => {
      expect(() => beside(fixture(member, {}, "One"))).toThrow(
        "Carousel.Slide must be rendered inside Carousel.",
      );
    },
    status: "holds",
  },
];
