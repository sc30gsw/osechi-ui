import { expect } from "vite-plus/test";
import { breakpointPixels, fixture, soon } from "#/spec/fixtures.ts";
import type { FunctionSpec, Reference, Rendered } from "#/spec/format.ts";
import type * as Library from "#/src/index.ts";

const reference = {
  props: [],
  parts: [],
  variables: [],
  exports: ["createMatches"],
} as const satisfies Reference;

const content = fixture("Box", {}, "Content");
const names = ["xs", "sm", "md", "lg", "xl"] as const;
const narrow = 400;

const libraryOf = ({ exports }: Rendered) => exports as unknown as typeof Library;

const given = {
  every: { base: "base", xs: "xs", sm: "sm", md: "md", lg: "lg", xl: "xl" },
  some: { base: "base", sm: "sm", lg: "lg" },
  noBase: { md: "md" },
  own: { base: "base", "1100px": "1100px", 700: "700", "50em": "50em", md: "md" },
  undefinedAtMd: { base: "base", sm: "sm", md: undefined },
} as const satisfies Readonly<Record<string, Library.MatchesValues<string | undefined>>>;

async function expectAt(
  { atWidth }: Rendered,
  width: number,
  value: () => unknown,
  expected: string | undefined,
): Promise<void> {
  await atWidth(width, () => soon(() => expect(value(), `at ${width}px`).toBe(expected)));
}

export const createMatchesSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    {
      id: "createMatches.value.each-breakpoint",
      says: "createMatches gives the value of the widest breakpoint reached, from the pixel a style prop applies it at",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const value = rendered.inside(() => libraryOf(rendered).createMatches(given.every));
        for (const [index, name] of names.entries()) {
          const pixels = breakpointPixels[name];
          await expectAt(rendered, pixels - 1, value, index === 0 ? "base" : names[index - 1]);
          await expectAt(rendered, pixels, value, name);
        }
      },
      status: "holds",
    },
    {
      id: "createMatches.value.theme-breakpoints",
      says: "createMatches takes the widths and the names of the theme's breakpoints, and sorts a width of your own among them",
      about: "export createMatches",
      fixture: {
        ...content,
        provider: { props: { theme: { breakpoints: { md: "500px", tablet: "35em" } } } },
      },
      assert: async (rendered) => {
        const values = { base: "base", tablet: "tablet", 520: "520", md: "md" };
        const value = rendered.inside(() => libraryOf(rendered).createMatches(values));
        await expectAt(rendered, 499, value, "base");
        await expectAt(rendered, 500, value, "md");
        await expectAt(rendered, 520, value, "520");
        await expectAt(rendered, 560, value, "tablet");
      },
      status: "holds",
    },
    {
      id: "createMatches.value.nearest-below",
      says: "a breakpoint with no value of its own takes the nearest narrower one that has one, down to base",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const value = rendered.inside(() => libraryOf(rendered).createMatches(given.some));
        await expectAt(rendered, breakpointPixels.xs, value, "base");
        await expectAt(rendered, breakpointPixels.md, value, "sm");
        await expectAt(rendered, breakpointPixels.xl, value, "lg");
      },
      status: "holds",
    },
    {
      id: "createMatches.value.own-widths",
      says: "a width of your own, a number or a text in px or em, counts by its size among the breakpoints, in whatever order they are listed",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const value = rendered.inside(() => libraryOf(rendered).createMatches(given.own));
        await expectAt(rendered, 699, value, "base");
        await expectAt(rendered, 700, value, "700");
        await expectAt(rendered, 799, value, "700");
        await expectAt(rendered, 800, value, "50em");
        await expectAt(rendered, breakpointPixels.md, value, "md");
        await expectAt(rendered, 1100, value, "1100px");
      },
      status: "holds",
    },
    {
      id: "createMatches.value.no-base",
      says: "without a base the value below the narrowest breakpoint listed is undefined",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const value = rendered.inside(() => libraryOf(rendered).createMatches(given.noBase));
        await expectAt(rendered, breakpointPixels.md, value, "md");
        await expectAt(rendered, breakpointPixels.sm, value, undefined);
        await expectAt(rendered, narrow, value, undefined);
      },
      status: "holds",
    },
    {
      id: "createMatches.value.undefined-counts",
      says: "a breakpoint listed with undefined gives undefined, not the narrower one's value",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const value = rendered.inside(() => libraryOf(rendered).createMatches(given.undefinedAtMd));
        await expectAt(rendered, breakpointPixels.sm, value, "sm");
        await expectAt(rendered, breakpointPixels.md, value, undefined);
      },
      status: "holds",
    },
    {
      id: "createMatches.values.followed",
      says: "values given as an accessor are followed at the width the page has",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const { createHovered, createMatches } = libraryOf(rendered);
        const [index, { setHovered }] = rendered.inside(() => createHovered());
        const value = rendered.inside(() =>
          createMatches(() => ({ base: `base ${index()}`, md: `md ${index()}` })),
        );
        await expectAt(rendered, breakpointPixels.md, value, "md -1");
        setHovered(2);
        rendered.update({});
        await expectAt(rendered, breakpointPixels.md, value, "md 2");
        await expectAt(rendered, narrow, value, "base 2");
      },
      status: "holds",
    },
    {
      id: "createMatches.loading.base",
      says: "createMatches gives base, whatever the width is, where nothing tells it one",
      about: "export createMatches",
      fixture: content,
      assert: async (rendered) => {
        const own = Object.getOwnPropertyDescriptor(window, "matchMedia") ?? {};
        await rendered.atWidth(breakpointPixels.xl, () => {
          Object.defineProperty(window, "matchMedia", { ...own, value: undefined });
          try {
            const value = rendered.inside(() => libraryOf(rendered).createMatches(given.every));
            expect(value(), "with no matchMedia").toBe("base");
          } finally {
            Object.defineProperty(window, "matchMedia", own);
          }
        });
      },
      status: "holds",
    },
  ],
};
