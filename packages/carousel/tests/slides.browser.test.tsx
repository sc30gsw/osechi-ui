import type { JSX } from "@solidjs/web";
import { Errored } from "solid-js";
import { expect, test } from "vite-plus/test";
import type { CarouselProps } from "#/src/Carousel.tsx";
import type { CarouselSlideProps } from "#/src/CarouselSlide.tsx";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

const { Carousel } = await import("#/dist/Carousel.jsx");
const { OsechiProvider } = await import("@osechi/core");

await builtStylesheetLoaded();

function shown(content: () => JSX.Element) {
  const host = drawn(content);
  const found = (selector: string) => {
    const element = host.querySelector<HTMLElement>(selector);
    if (element === null) throw new Error(`the page has no ${selector}.`);
    return element;
  };
  return { found, slide: () => found('[role="group"]') };
}

const withOneSlide = (
  props: CarouselProps,
  slide: CarouselSlideProps = {},
  inside: () => JSX.Element = () => null,
) =>
  shown(() => (
    <Carousel aria-label="Photos" height={200} {...props}>
      <Carousel.Slide {...slide}>{inside()}</Carousel.Slide>
    </Carousel>
  ));

test.each([
  { slideSize: "50%", includeGapInSize: true, width: 190 },
  { slideSize: " 50% ", includeGapInSize: true, width: 190 },
  { slideSize: "50% + 10px", includeGapInSize: true, width: 190 },
  { slideSize: "10px + 50%", includeGapInSize: true, width: 190 },
  { slideSize: "5%", includeGapInSize: true, width: 1 },
  { slideSize: "12.25%", includeGapInSize: true, width: 31.45 },
  { slideSize: "calc(25% + 100px)", includeGapInSize: true, width: 180 },
  { slideSize: "200px", includeGapInSize: true, width: 180 },
  { slideSize: "10em", includeGapInSize: true, width: 140 },
  { slideSize: "50%", includeGapInSize: false, width: 200 },
])(
  "with a gap of 20 a slide of '$slideSize' in 400 pixels is $width wide, the gap taken out of it: $includeGapInSize",
  ({ width, ...props }) => {
    const { slide } = withOneSlide({ ...props, slideGap: 20 });
    expect(slide().getBoundingClientRect().width).toBeCloseTo(width, 0);
  },
);

test.each([
  { slideSize: "max-content", width: 120 },
  { slideSize: "min-content", width: 60 },
  { slideSize: " Min-Content ", width: 60 },
])("a slide of '$slideSize' is as wide as its content asks: $width", ({ slideSize, width }) => {
  const box = { display: "inline-block", width: "60px" };
  const { slide } = withOneSlide({ slideSize, slideGap: 20 }, {}, () => (
    <div style={{ "font-size": 0 }}>
      <span style={box} /> <span style={box} />
    </div>
  ));
  expect(slide().getBoundingClientRect().width).toBeCloseTo(width, 0);
});

test.each([
  { orientation: "horizontal", given: { w: 90 }, width: 90, height: 200 },
  { orientation: "horizontal", given: { h: 90 }, width: 200, height: 90 },
  { orientation: "vertical", given: { h: 90 }, width: 400, height: 90 },
  { orientation: "vertical", given: { w: 90 }, width: 90, height: 100 },
] as const)(
  "a slide given $given in a $orientation carousel of half-size slides is $width by $height",
  ({ orientation, given, width, height }) => {
    const { slide } = withOneSlide({ orientation, slideSize: "50%" }, given);
    const box = slide().getBoundingClientRect();
    expect([Math.round(box.width), Math.round(box.height)]).toEqual([width, height]);
  },
);

test("a slide is named, tells its orientation and takes the name an app gives it", () => {
  const plain = withOneSlide({ orientation: "vertical" }).slide();
  expect(plain.getAttribute("aria-label")).toBe("Carousel slide");
  expect(plain.dataset.orientation).toBe("vertical");
  expect(plain.classList).toContain(Carousel.Slide.classes.root);
  expect(withOneSlide({}, { "aria-label": "Sea" }).slide().getAttribute("aria-label")).toBe("Sea");
});

const themedSlide = "CarouselSlide";

test("a theme gives every slide its default props", () => {
  const { slide } = shown(() => (
    <OsechiProvider theme={{ components: { [themedSlide]: { defaultProps: { title: "Photo" } } } }}>
      <Carousel aria-label="Photos">
        <Carousel.Slide>Alone</Carousel.Slide>
      </Carousel>
    </OsechiProvider>
  ));
  expect(slide().title).toBe("Photo");
});

test("a slide outside a carousel says which component it needs", () => {
  const { found } = shown(() => (
    <Errored fallback={(error) => <output>{String(error())}</output>}>
      <Carousel.Slide>Alone</Carousel.Slide>
    </Errored>
  ));
  expect(found("output").textContent).toContain("Carousel.Slide must be rendered inside Carousel.");
});

test("the sizes and spaces of a carousel take a number, a length and a step of the spacing scale", () => {
  const { found } = withOneSlide({ controlSize: 50, controlsOffset: "xl", slideGap: "lg" });
  expect(found('[aria-label="Next slide"]').getBoundingClientRect().width).toBe(50);
  expect(getComputedStyle(found(".osechi-Carousel-controls")).paddingInlineStart).toBe("32px");
  expect(getComputedStyle(found(".osechi-Carousel-container")).columnGap).toBe("20px");
  const numbered = withOneSlide({ controlsOffset: 30 });
  expect(getComputedStyle(numbered.found(".osechi-Carousel-controls")).paddingInlineStart).toBe(
    "30px",
  );
});

test("a slide size and a gap keyed by a breakpoint follow the width of the page", () => {
  const { found, slide } = withOneSlide({
    slideSize: { base: "100%", xs: "25%" },
    slideGap: { base: 0, xs: 40 },
    includeGapInSize: false,
  });
  const isWide = matchMedia("(min-width: 36em)").matches;
  expect(getComputedStyle(found(".osechi-Carousel-container")).columnGap).toBe(
    isWide ? "40px" : "0px",
  );
  expect(slide().getBoundingClientRect().width).toBeCloseTo(isWide ? 100 : 400, 0);
});
