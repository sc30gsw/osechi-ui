import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookSpec, Props } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const counted = (props: Props = {}) =>
  unbuilt("Indicator", { label: 3, ...props }, [unbuilt("Box", { w: 40, h: 40 })]);
const at = { part: "indicator" } as const;

export const indicatorLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(counted(), "background-color", visualReference[scheme].accent, undefined, { scheme, at }),
    looks(counted(), "color", visualReference[scheme].accentForeground, undefined, { scheme, at }),
    looks(
      counted({ withBorder: true }),
      "border-top-color",
      visualReference[scheme].background,
      undefined,
      { scheme, at },
    ),
  ]),
  looks(counted(), "font-size", "0.75rem", undefined, { at }),
  looks(counted(), "font-weight", "500", undefined, { at }),
  looks(counted(), "border-top-left-radius", "9999px", undefined, { at }),
  looks(counted(), "padding-inline-start", "0.3125rem", undefined, { at }),
];
