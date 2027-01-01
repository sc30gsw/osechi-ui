import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, statuses } from "#/spec/look/reference.ts";

const segments = (props: Partial<PropsOf<"SegmentedControl">> = {}) =>
  fixture("SegmentedControl", { "aria-label": "View", data: ["Day", "Week"], ...props });

const at = (part: string) => ({ at: { part } }) as const;

const track = {
  light: "oklch(0.2103 0.0059 285.89 / 0.045)",
  dark: "oklch(0.9911 0 0 / 0.09)",
} as const;
const mark = { light: "oklch(1 0 0)", dark: "oklch(0.3964 0.01 285.93)" } as const;
const chosen = { light: "oklch(0.2103 0.0059 285.89)", dark: "oklch(0.9911 0 0)" } as const;
const resting = {
  light: "oklch(0.5517 0.0138 285.94)",
  dark: "oklch(0.705 0.015 286.07)",
} as const;

export const segmentedControlLook: LookSpec = [
  looks(segments(), "padding-top", "4px"),
  looks(segments(), "height", "40px"),
  looks(segments(), "height", "32px", undefined, at("label")),
  looks(segments(), "font-size", "14px", undefined, at("label")),
  looks(segments(), "font-weight", "500", undefined, at("label")),
  looks(segments({ disabled: true }), "opacity", statuses.disabledOpacity),
  ...schemes.flatMap((scheme) => [
    looks(segments(), "background-color", track[scheme], undefined, { scheme }),
    looks(segments(), "background-color", mark[scheme], undefined, { ...at("indicator"), scheme }),
    looks(segments(), "color", chosen[scheme], undefined, { ...at("label"), scheme }),
    looks(
      segments({ data: [{ value: "Day", label: "Day", disabled: true }, "Week"] }),
      "color",
      resting[scheme],
      undefined,
      { ...at("label"), scheme },
    ),
  ]),
];
