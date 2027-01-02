import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const behaviourWrites = {
  viewport: ["overflow", "scrollbar-width"],
  content: [
    "min-width",
    ...["x", "y"].flatMap((axis) =>
      [`overflow-${axis}-start`, `overflow-${axis}-end`, `progress-${axis}`].map(
        (name) => `--scroll-area-${name}`,
      ),
    ),
  ],
  scrollbar: [
    "position",
    "touch-action",
    "user-select",
    "-webkit-user-select",
    "top",
    "bottom",
    "display",
    "pointer-events",
  ],
  thumb: ["width", "height", "transform", "display"],
  corner: ["position", "bottom", "width", "height", "display"],
} as const;

const behaviourWritesUnstyled = {
  root: ["position"],
  scrollbar: ["inset-inline-start", "inset-inline-end"],
  corner: ["inset-inline-end"],
} as const;

export const scrollAreaFixtures = {
  ScrollArea: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", type: "always" },
    behaviourWrites,
    behaviourWritesUnstyled,
    keptOff: {
      offsetScrollbars: true,
      overscrollBehavior: "none",
      scrollFade: true,
      scrollHideDelay: 1,
      scrollbars: "y",
      startScrollPosition: { x: 0, y: 0 },
      type: "always",
      verticalScrollbarPosition: "left",
      viewportProps: {},
    },
  },
  ScrollAreaAutosize: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", type: "always" },
    wraps: "ScrollArea",
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof scrollAreaFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
