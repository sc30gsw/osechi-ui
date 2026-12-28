import { looks, unbuilt } from "#/spec/fixtures.ts";
import type { LookEntry, LookProperty, LookSpec, Props } from "#/spec/format.ts";
import { mix, schemes, visualReference } from "#/spec/look/reference.ts";

const alert = (props: Props = {}) =>
  unbuilt("Alert", { title: "Title", icon: "!", withCloseButton: true, ...props }, "Message");

const atPart = (part: string, property: LookProperty, value: string): LookEntry =>
  looks(alert(), property, value, undefined, { at: { part } });

export const alertLook: LookSpec = [
  looks(alert(), "border-top-left-radius", "1.5rem"),
  looks(alert(), "padding-top", "0.75rem"),
  looks(alert(), "padding-inline-start", "1rem"),
  ...schemes.flatMap((scheme) =>
    ["light", "white", "default"].map((variant) =>
      looks(alert({ variant }), "box-shadow", visualReference[scheme].surfaceShadow, undefined, {
        scheme,
      }),
    ),
  ),
  looks(alert({ variant: "outline" }), "box-shadow", "none"),
  atPart("wrapper", "column-gap", "1rem"),
  atPart("icon", "width", "24px"),
  atPart("icon", "height", "24px"),
  atPart("title", "font-size", "0.875rem"),
  atPart("title", "font-weight", "500"),
  atPart("title", "height", "24px"),
  atPart("message", "font-size", "0.875rem"),
  atPart("message", "height", "20px"),
  ...["light", "filled"].map((variant) =>
    looks(alert({ variant }), "background-color", "transparent", undefined, {
      at: { part: "closeButton" },
    }),
  ),
  ...(["hover", "pressed"] as const).map((state) =>
    looks(
      alert({ attributes: { closeButton: { disabled: true } } }),
      "background-color",
      "transparent",
      undefined,
      { at: { part: "closeButton" }, state },
    ),
  ),
  ...schemes.flatMap((scheme) => {
    const {
      accent,
      accentForeground,
      foreground,
      muted,
      neutral,
      neutralForeground,
      softForeground,
      surface,
    } = visualReference[scheme];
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
      ...(["hover", "pressed"] as const).map((state) =>
        looks(
          alert({ variant: "default" }),
          "background-color",
          scheme === "light" ? neutral : mix(neutral, 96, neutralForeground, 4),
          undefined,
          { ...at("closeButton"), state },
        ),
      ),
      looks(
        alert({ variant: "filled" }),
        "background-color",
        mix(accent, 90, accentForeground, 10),
        undefined,
        { ...at("closeButton"), state: "hover" },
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
      looks(alert({ variant: "default" }), "border-top-color", "transparent", undefined, {
        scheme,
      }),
      looks(alert({ variant: "default" }), "color", foreground, undefined, at("title")),
    ];
  }),
];
