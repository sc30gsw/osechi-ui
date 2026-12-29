import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const stat = (props: PropsOf<"Stat"> = {}) =>
  fixture("Stat", {
    label: "Revenue",
    value: 1340.5,
    prefix: "$",
    suffix: "USD",
    diff: 4.1,
    icon: "i",
    ...props,
  });

const atPart = (
  part: string,
  property: LookProperty,
  value: string,
  props?: PropsOf<"Stat">,
): LookEntry => looks(stat(props), property, value, undefined, { at: { part } });

const sizes = {
  xs: { gap: "8px", value: "20px", label: "0.75rem", icon: "34px" },
  sm: { gap: "10px", value: "24px", label: "0.75rem", icon: "40px" },
  md: { gap: "12px", value: "30px", label: "0.875rem", icon: "46px" },
  lg: { gap: "14px", value: "36px", label: "0.875rem", icon: "54px" },
  xl: { gap: "16px", value: "44px", label: "1rem", icon: "62px" },
} as const;

export const statLook: LookSpec = [
  atPart("label", "white-space", "nowrap"),
  atPart("value", "font-weight", "700"),
  atPart("prefix", "font-size", "19.5px"),
  atPart("diffIcon", "width", "11.9px"),
  ...Object.entries(sizes).flatMap(([size, lengths]) => [
    looks(stat({ size }), "column-gap", lengths.gap),
    atPart("value", "font-size", lengths.value, { size }),
    atPart("label", "font-size", lengths.label, { size }),
    atPart("diff", "font-size", lengths.label, { size }),
    atPart("icon", "width", lengths.icon, { size }),
    atPart("icon", "height", lengths.icon, { size }),
  ]),
  atPart("value", "font-size", "50px", { size: 50 }),
  atPart("label", "font-size", "50px", { size: 50 }),
  ...schemes.flatMap((scheme) => {
    const { foreground, muted } = visualReference[scheme];
    const at = (part: string) => ({ at: { part }, scheme });
    return [
      looks(stat(), "color", muted, undefined, at("label")),
      looks(stat(), "color", foreground, undefined, at("value")),
      looks(stat({ color: "blue" }), "color", muted, undefined, at("prefix")),
      looks(stat(), "color", muted, undefined, at("suffix")),
      looks(stat(), "color", muted, undefined, at("icon")),
      looks(stat({ diff: 0 }), "color", muted, undefined, at("diff")),
    ];
  }),
];
