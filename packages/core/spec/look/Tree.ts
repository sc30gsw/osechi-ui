import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";
import { treeData } from "#/spec/tree-data.ts";

const label = { part: "label" } as const;

const tree = (props: Partial<PropsOf<"Tree">> = {}) =>
  fixture("Tree", { data: treeData, "aria-label": "Files", ...props });

const selects = { selectOnClick: true } as const;

export const treeLook: LookSpec = [
  looks(tree(), "height", "36px", undefined, { at: label }),
  looks(tree(), "border-start-start-radius", "16px", undefined, { at: label }),
  looks(tree(), "column-gap", "12px", undefined, { at: label }),
  looks(tree(), "font-size", "14px", undefined, { at: label }),
  looks(tree(), "padding-top", "6px", undefined, { at: label }),
  looks(tree(), "padding-inline-start", "8px", undefined, { at: label }),
  looks(tree(), "cursor", "pointer", undefined, { at: label }),
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    return [
      looks(tree(), "color", tokens.foreground, undefined, { at: label, scheme }),
      looks(tree(), "background-color", "rgba(0, 0, 0, 0)", undefined, { at: label, scheme }),
      looks(tree(selects), "background-color", tokens.neutral, undefined, {
        at: label,
        scheme,
        state: "hover",
      }),
    ];
  }),
];
