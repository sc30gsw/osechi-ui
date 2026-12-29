import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec } from "#/spec/format.ts";
import { schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const japan = { value: "jp", label: "Japan" };
const data = [{ value: "asia", label: "Asia", children: [japan] }];
const cities = [{ value: "tokyo", label: "Tokyo" }];
const threeLevels = [{ value: "asia", label: "Asia", children: [{ ...japan, children: cities }] }];

const cascader = (props: Record<string, unknown> = {}) =>
  fixture("Cascader", { "aria-label": "Place", data, ...props });

const opened = cascader({
  defaultDropdownOpened: true,
  defaultValue: ["asia", "jp"],
  comboboxProps: { withinPortal: false },
});

const earlier = cascader({
  data: threeLevels,
  defaultDropdownOpened: true,
  defaultValue: ["asia", "jp", "tokyo"],
  maxDisplayedLevels: 1,
  comboboxProps: { withinPortal: false },
});

const at = { part: "input" };
const levels = { part: "columnsOverflow" };
const option = { part: "columnOption" };

export const cascaderLook: LookSpec = [
  ...schemes.flatMap((scheme) => [
    looks(cascader(), "color", visualReference[scheme].foreground, undefined, { at, scheme }),
    looks(cascader(), "background-color", visualReference[scheme].surface, undefined, {
      at,
      scheme,
    }),
    looks(opened, "background-color", visualReference[scheme].surface, undefined, {
      at: { part: "dropdown" },
      scheme,
    }),
    looks(opened, "color", visualReference[scheme].muted, undefined, {
      at: { part: "columnOptionIcon" },
      scheme,
    }),
    looks(earlier, "color", visualReference[scheme].muted, undefined, { at: levels, scheme }),
    ...(["hover", "pressed"] as const).flatMap((state) => [
      looks(earlier, "color", visualReference[scheme].foreground, undefined, {
        at: levels,
        scheme,
        state,
      }),
      looks(earlier, "background-color", visualReference[scheme].neutral, undefined, {
        at: levels,
        scheme,
        state,
      }),
    ]),
  ]),
  looks(cascader(), "height", "40px", undefined, { at }),
  looks(cascader(), "height", "36px", undefined, { at, media: { width: "md" } }),
  looks(cascader(), "cursor", "pointer", undefined, { at }),
  looks(cascader({ searchable: true }), "cursor", "text", undefined, { at }),
  looks(cascader({ error: "Pick one" }), "outline-width", "1px", undefined, { at }),
  looks(cascader({ disabled: true }), "opacity", statuses.disabledOpacity, undefined, { at }),
  looks(opened, "height", "36px", undefined, { at: option }),
  looks(opened, "border-top-left-radius", "16px", undefined, { at: option }),
  looks(opened, "width", "200px", undefined, { at: { part: "column" } }),
];
