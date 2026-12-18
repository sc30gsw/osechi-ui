import { expect, test } from "vite-plus/test";
import { inPageOrder } from "#/apps/playground/src/section-order.ts";

function section(name: string, pageOrder?: number) {
  return Object.assign(() => name, pageOrder === undefined ? {} : { pageOrder });
}

test(
  "the playground renders its sections in ascending pageOrder, and two sections with one pageOrder in file name order, whatever order the glob lists them in",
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
    "gives its component no pageOrder",
    { RiceSection: section("Rice") },
    "set RiceSection.pageOrder",
  ],
  [
    "gives its component a pageOrder that is no finite number",
    { RiceSection: section("Rice", Number.NaN) },
    "set RiceSection.pageOrder",
  ],
  [
    "exports no component named after its file",
    { Rice: section("Rice", 10) },
    "export the section's component as RiceSection.",
  ],
])(
  "a section module that %s fails the page, naming its file and the fix",
  { tags: ["rule:playground-sections-page-order"] },
  (_, module, said) => {
    expect(() => inPageOrder({ "./sections/RiceSection.tsx": module })).toThrow(
      `./sections/RiceSection.tsx: ${said}`,
    );
  },
);
