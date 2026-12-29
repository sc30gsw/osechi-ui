import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, PropsOf } from "#/spec/format.ts";
import { schemes, visualReference } from "#/spec/look/reference.ts";

const line = (props: PropsOf<"Timeline"> = {}, item: PropsOf<"Timeline.Item"> = {}) =>
  fixture("Timeline", props, [
    fixture("Timeline.Item", { title: "Ordered", bullet: "1", ...item }, "At nine"),
  ]);

const atPart = (
  part: string,
  property: LookProperty,
  value: string,
  props?: PropsOf<"Timeline">,
): LookEntry => looks(line(props), property, value, undefined, { at: { part } });

export const timelineLook: LookSpec = [
  atPart("itemBullet", "width", "20px"),
  atPart("itemBullet", "height", "20px"),
  atPart("itemBullet", "border-top-width", "4px"),
  atPart("itemBullet", "width", "32px", { bulletSize: 32 }),
  atPart("itemBullet", "border-top-width", "2px", { lineWidth: 2 }),
  atPart("itemTitle", "font-weight", "500"),
  atPart("itemBody", "padding-inline-start", "16px"),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, border, foreground } = visualReference[scheme];
    const at = (part: string) => ({ at: { part }, scheme });
    return [
      looks(line(), "color", foreground, undefined, at("itemTitle")),
      looks(line(), "background-color", border, undefined, at("itemBullet")),
      looks(line({ active: 0 }), "background-color", accent, undefined, at("itemBullet")),
      looks(line({ active: 0 }), "color", accentForeground, undefined, at("itemBullet")),
    ];
  }),
];
