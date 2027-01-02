import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const dropzoneFixtures = {
  Dropzone: {
    outOfAnAgentsReach: "a file",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { onDrop: () => undefined, progress: 40, children: "Content" },
    rendersWith: ["onDrop"],
    drawnBy: { progress: "Progress" },
    drawings: [{ onDrop: () => undefined, loading: true, children: "Content" }],
  },
  DropzoneFullScreen: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { onDrop: () => undefined, withinPortal: false, progress: 40, children: "Content" },
    rendersWith: ["onDrop"],
    standalone: true,
    controlPart: "dropzone",
    keptStyle: { opacity: "0", "pointer-events": "none", visibility: "hidden" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof dropzoneFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
