import { join } from "node:path";
import { beforeAll, expect, test } from "vite-plus/test";
import { repositoryRoot } from "../../../scripts/repository.ts";
import { specsOfEachComponent } from "../../../scripts/story-controls.ts";
import { analyseTheLibraryFirst } from "../../../tests/support/every-component.ts";
import { breakpointNames, breakpointsAlikeAt, separatingWidths } from "#/every-breakpoint.ts";
import {
  isCssWideKeyword,
  type KeywordCall,
  keywordGroupsOfAnInheritedProperty,
  keywordGroupsOfAPropertyNotInherited,
  keywordGroupsOfAPropertySetByAVariable,
} from "#/every-value.tsx";
import type { AlikeGroup } from "#/every-value-judge.ts";
import { type IndexedStoryFile, indexedStoryFiles } from "#/tests/support/stories.ts";

const indexTimeout = 60_000;
let stories: EveryValueStory[] = [];

beforeAll(async () => {
  stories = (await Promise.all((await indexedStoryFiles()).map(everyValueStoriesIn))).flat();
}, indexTimeout);

analyseTheLibraryFirst();

const isAnotherNamedType = (type: string) => /^\w+$/.test(type) && !type.endsWith("Breakpoint");

const byText = (a: string, b: string) => a.localeCompare(b);

type EveryValue = {
  readonly prop: string;
  readonly viewport: number | undefined;
  readonly alike: readonly (AlikeGroup & { readonly from?: KeywordCall })[];
};

type EveryValueStory = EveryValue & {
  readonly name: string;
  readonly options: readonly string[];
};

type StoryLike = {
  readonly parameters?: { readonly everyValue?: EveryValue };
};

type MetaLike = {
  readonly argTypes?: Readonly<Record<string, { readonly options?: readonly unknown[] }>>;
};

function groupsFrom(call: KeywordCall) {
  switch (call.helper) {
    case "notInherited":
      return keywordGroupsOfAPropertyNotInherited(...call.values);
    case "inherited":
      return keywordGroupsOfAnInheritedProperty(...call.values);
    case "variable":
      return keywordGroupsOfAPropertySetByAVariable(...call.values);
  }
}

async function everyValueStoriesIn({ file, stories: names }: IndexedStoryFile) {
  const module: Record<string, StoryLike | undefined> & { default?: MetaLike } = await import(
    join(repositoryRoot, file)
  );
  return [...names].flatMap((name): EveryValueStory[] => {
    const everyValue = module[name]?.parameters?.everyValue;
    if (everyValue === undefined) return [];
    const options = module.default?.argTypes?.[everyValue.prop]?.options ?? [];
    return [{ ...everyValue, name: `${file} ${name}`, options: options.map(String) }];
  });
}

test("the widths that separate the breakpoints lie between each two neighbours, so at some width every two breakpoints fall on different sides", () => {
  const apart = breakpointNames.flatMap((name, at) =>
    breakpointNames.slice(at + 1).map((other) => [name, other]),
  );
  const told = apart.filter((pair) =>
    separatingWidths.some(
      (width) =>
        !breakpointsAlikeAt(width).some((group) => pair.every((name) => group.includes(name))),
    ),
  );
  expect(told).toEqual(apart);
});

test("every prop that takes a breakpoint has an everyValueOf story at each width that separates two breakpoints, and none at another width or at none", async () => {
  const breakpointProps = new Set(
    Object.values(specsOfEachComponent()).flatMap((specs) =>
      specs.flatMap(({ name, options, scale, type }) =>
        scale === undefined &&
        !isAnotherNamedType(type) &&
        JSON.stringify((options ?? []).map(String).sort(byText)) ===
          JSON.stringify([...breakpointNames].sort(byText))
          ? [name]
          : [],
      ),
    ),
  );
  const gaps = [...breakpointProps].flatMap((prop) => {
    const widths = stories
      .filter((story) => story.prop === prop)
      .map(({ viewport }) => String(viewport ?? "no viewport"))
      .sort(byText);
    const wanted = separatingWidths.map(String).sort(byText);
    return JSON.stringify(widths) === JSON.stringify(wanted)
      ? []
      : [
          `${prop}: its everyValueOf stories run at ${widths.join(", ") || "no width"}, where each of ${wanted.join(", ")} needs one, made by everyBreakpointValueAt(meta, "${prop}", width).`,
        ];
  });

  expect(breakpointProps.size).toBeGreaterThan(0);
  expect(gaps).toEqual([]);
});

test(
  "every everyValueOf story of a prop that takes CSS-wide keywords declares them alike only through one of the keyword helpers, for its own values",
  { tags: ["rule:story-everyvalueof-apps-storybook"] },
  () => {
    const withKeywords = stories.filter(({ options }) => options.some(isCssWideKeyword));
    const strays = withKeywords.flatMap(({ name, options, alike }) => {
      const declared = alike.filter(({ values }) => values.some(isCssWideKeyword));
      const from = declared[0]?.from;
      if (from === undefined) {
        return [`${name} declares its CSS-wide keywords alike without a keyword helper`];
      }
      const given = groupsFrom(from);
      const own = options.filter((value) => !isCssWideKeyword(value));
      return [
        ...(JSON.stringify(given) === JSON.stringify(declared)
          ? []
          : [
              `${name} declares its CSS-wide keywords alike as ${JSON.stringify(declared)}, not as the helper it called gives them`,
            ]),
        ...from.values
          .filter((value) => !own.includes(value))
          .map(
            (value) => `${name} gives the keyword helper ${value}, which is not one of its values`,
          ),
      ];
    });

    expect(withKeywords.length).toBeGreaterThan(0);
    expect(strays).toEqual([]);
  },
);
