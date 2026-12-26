import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const code = (props: PropsOf<"Code"> = {}) => fixture("Code", props, "npm install");
const block = (props: PropsOf<"Code"> = {}) => code({ block: true, ...props });

const focusedBlock = block({ tabindex: 0 });
const focused = { state: "focus-visible" } as const;

export const codeLook: LookSpec = [
  looks(focusedBlock, "outline-style", "solid", undefined, focused),
  looks(focusedBlock, "outline-width", statuses.focusRingWidth, undefined, focused),
  looks(focusedBlock, "outline-offset", statuses.focusRingOffset, undefined, focused),
  looks(focusedBlock, "outline-color", visualReference.light.accent, undefined, focused),
  looks(code(), "font-size", "0.875rem"),
  looks(code(), "line-height", "20px"),
  looks(code(), "padding-top", "0.125rem"),
  looks(code(), "padding-inline-start", "0.375rem"),
  looks(code(), "border-top-left-radius", "0.375rem"),
  looks(block(), "font-size", "0.875rem"),
  looks(block(), "line-height", "22.75px"),
  looks(block(), "padding-top", "1rem"),
  looks(block(), "padding-inline-start", "1rem"),
  looks(block(), "border-top-left-radius", "0.75rem"),
  ...schemes.flatMap((scheme) =>
    [code(), block()].flatMap((given) => [
      looks(given, "background-color", visualReference[scheme].neutral, undefined, { scheme }),
      looks(given, "color", visualReference[scheme].foreground, undefined, { scheme }),
    ]),
  ),
  ...schemes.map((scheme) =>
    looks(code({ color: "blue" }), "background-color", visualReference[scheme].accent, undefined, {
      scheme,
    }),
  ),
];
