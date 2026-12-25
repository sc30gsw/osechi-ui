import { expect, expectTypeOf, test } from "vite-plus/test";
import { inPageOrder, placeOnPage, sectionsNamed } from "#/apps/playground/src/section-order.ts";

function section(name: string, order?: number) {
  const component = () => name;
  if (order !== undefined) placeOnPage(component, order);
  return component;
}

test(
  "the playground renders its sections in ascending order of placeOnPage, and two sections placed at one order in file name order, whatever order the glob lists them in",
  { tags: ["rule:playground-sections-page-order"] },
  () => {
    const soup = section("Soup", 20);
    const rice = section("Rice", 10);
    const fruit = section("Fruit", 20);
    expect(
      inPageOrder({
        "./sections/SoupSection.tsx": { SoupSection: soup },
        "./sections/RiceSection.tsx": { RiceSection: rice },
        "./sections/FruitSection.tsx": { FruitSection: fruit },
      }),
    ).toEqual([rice, fruit, soup]);
  },
);

test.each([
  [
    "never places its component on the page",
    "./sections/RiceSection.tsx",
    { RiceSection: section("Rice") },
    "call placeOnPage(RiceSection, <number>)",
  ],
  [
    "places its component at an order that is no finite number",
    "./sections/RiceSection.tsx",
    { RiceSection: section("Rice", Number.NaN) },
    "call placeOnPage(RiceSection, <number>)",
  ],
  [
    "exports no component named after its file",
    "./sections/RiceSection.tsx",
    { Rice: section("Rice", 10) },
    "export the section's component as RiceSection.",
  ],
  [
    "has a file name that does not end in Section.tsx",
    "./sections/Rice.tsx",
    { RiceSection: section("Rice", 10) },
    "name the section file <Name>Section.tsx.",
  ],
])(
  "a section module that %s fails the page, naming its file and the fix",
  { tags: ["rule:playground-sections-page-order"] },
  (_, path, module, said) => {
    expect(() => inPageOrder({ [path]: module })).toThrow(`${path}: ${said}`);
  },
);

test(
  "placeOnPage takes, in its type, a component whose props may all be left out and no component that needs a prop, as the page renders each section with none",
  { tags: ["rule:playground-sections-page-order"] },
  () => {
    type Placeable = Parameters<typeof placeOnPage>[0];
    expectTypeOf<() => string>().toExtend<Placeable>();
    expectTypeOf<(props: { readonly label?: string }) => string>().toExtend<Placeable>();
    expectTypeOf<(props: { readonly label: string }) => string>().not.toExtend<Placeable>();
  },
);

const riceAndSoup = {
  "./sections/RiceSection.tsx": { RiceSection: section("Rice", 10) },
  "./sections/SoupSection.tsx": { SoupSection: section("Soup", 20) },
};

test(
  "a page asked for some sections shows those alone, and a page asked for none shows them all",
  { tags: ["rule:playground-section-alone"] },
  () => {
    expect(Object.keys(sectionsNamed(riceAndSoup, ["SoupSection"]))).toEqual([
      "./sections/SoupSection.tsx",
    ]);
    expect(sectionsNamed(riceAndSoup, [])).toEqual(riceAndSoup);
  },
);

test(
  "a page asked for a section no file holds fails, naming the section",
  { tags: ["rule:playground-section-alone"] },
  () => {
    expect(() => sectionsNamed(riceAndSoup, ["RiceSection", "BreadSection"])).toThrow(
      "BreadSection: apps/playground/src/sections holds no BreadSection.tsx.",
    );
  },
);
