import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const link = (props: PropsOf<"Link"> = {}) =>
  fixture("Link", { href: "#link", ...props }, "A link");

const lines = [
  ["always", "underline", "underline"],
  ["hover", "none", "underline"],
  ["not-hover", "underline", "none"],
  ["never", "none", "none"],
] as const;

export const linkLook: LookSpec = [
  looks(link(), "font-weight", "500"),
  looks(link(), "cursor", "pointer"),
  looks(link(), "border-top-left-radius", "0.75rem"),
  looks(link(), "text-decoration-thickness", "1.5px"),
  looks(link(), "text-underline-offset", "4px"),
  ...lines.flatMap(([underline, rest, hover]) => [
    looks(link({ underline }), "text-decoration-line", rest),
    looks(link({ underline }), "text-decoration-line", hover, undefined, { state: "hover" }),
  ]),
  looks(
    link({ variant: "gradient", underline: "hover" }),
    "text-decoration-line",
    "none",
    undefined,
    {
      state: "hover",
    },
  ),
  ...schemes.flatMap((scheme) => {
    const focused = { scheme, state: "focus-visible" } as const;
    return [
      looks(link(), "color", visualReference[scheme].foreground, undefined, { scheme }),
      looks(link(), "text-decoration-color", visualReference[scheme].muted, undefined, { scheme }),
      looks(link(), "text-decoration-color", visualReference[scheme].foreground, undefined, {
        scheme,
        state: "hover",
      }),
      looks(link(), "outline-style", "solid", undefined, focused),
      looks(link(), "outline-width", statuses.focusRingWidth, undefined, focused),
      looks(link(), "outline-offset", statuses.focusRingOffset, undefined, focused),
      looks(link(), "outline-color", visualReference[scheme].accent, undefined, focused),
    ];
  }),
];
