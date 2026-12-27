import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { mix, schemes, visualReference } from "#/spec/look/reference.ts";

const alert = (props: Props = {}) =>
  unbuilt("Alert", { title: "Title", icon: "!", withCloseButton: true, ...props }, "Message");

const surfaceShadow =
  "0 2px 4px 0 oklch(0 0 0 / 0.04), 0 1px 2px 0 oklch(0 0 0 / 0.06), 0 0 1px 0 oklch(0 0 0 / 0.06)";

const atPart = (part: string, property: LookProperty, value: string): LookEntry =>
  looks(alert(), property, value, undefined, { at: { part } });

export const alertLook: LookSpec = [
  looks(alert(), "border-top-left-radius", "1.5rem"),
  looks(alert(), "padding-top", "0.75rem"),
  looks(alert(), "padding-inline-start", "1rem"),
  looks(alert({ variant: "white" }), "box-shadow", surfaceShadow),
  looks(alert({ variant: "default" }), "box-shadow", surfaceShadow),
  looks(alert(), "box-shadow", surfaceShadow),
  looks(alert({ variant: "outline" }), "box-shadow", "none"),
  atPart("wrapper", "column-gap", "1rem"),
  atPart("icon", "width", "24px"),
  atPart("icon", "height", "24px"),
  atPart("title", "font-size", "0.875rem"),
  atPart("title", "font-weight", "500"),
  atPart("title", "height", "24px"),
  atPart("message", "font-size", "0.875rem"),
  atPart("message", "height", "20px"),
  ...schemes.flatMap((scheme) => {
    const { accent, accentForeground, border, foreground, muted, softForeground, surface } =
      visualReference[scheme];
    const at = (part: string) => ({ at: { part }, scheme });
    return [
      looks(alert(), "background-color", surface, undefined, { scheme }),
      looks(
        alert(),
        "color",
        mix(accent, softForeground[0], foreground, softForeground[1]),
        undefined,
        at("title"),
      ),
      looks(alert(), "color", muted, undefined, at("message")),
      looks(alert({ variant: "unlisted" }), "color", muted, undefined, at("message")),
      looks(alert({ variant: "outline" }), "color", foreground, undefined, at("message")),
      looks(alert({ variant: "filled" }), "background-color", accent, undefined, { scheme }),
      looks(alert({ variant: "filled" }), "color", accentForeground, undefined, at("message")),
      ...["default", "white"].flatMap((variant) => [
        looks(alert({ variant }), "background-color", surface, undefined, { scheme }),
        looks(alert({ variant }), "color", muted, undefined, at("message")),
      ]),
      ...["outline", "transparent"].map((variant) =>
        looks(alert({ variant }), "background-color", "transparent", undefined, { scheme }),
      ),
      ...["outline", "transparent", "white"].map((variant) =>
        looks(alert({ variant }), "color", accent, "Button 22", at("title")),
      ),
      looks(alert({ variant: "outline" }), "border-top-color", accent, "Button 22", { scheme }),
      looks(alert({ variant: "default" }), "border-top-color", border, undefined, { scheme }),
      looks(alert({ variant: "default" }), "color", foreground, undefined, at("title")),
    ];
  }),
];
