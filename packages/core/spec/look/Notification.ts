import { fixture, looks } from "#/spec/fixtures.ts";
import type { LookSpec, PropsOf } from "#/spec/format.ts";
import { raised } from "#/spec/look/button-family.ts";
import { mix, schemes, visualReference } from "#/spec/look/reference.ts";

const notification = (props: PropsOf<"Notification"> = {}) =>
  fixture("Notification", { title: "Saved", ...props }, "Your profile is up to date.");

const description = { part: "description" } as const;
const title = { part: "title" } as const;
const action = { part: "action" } as const;
const withAction = notification({ actionProps: { children: "Undo" } });
const phone = { at: action, media: { width: "narrow" } } as const;
const wide = { at: action, media: { width: "wide" } } as const;

export const notificationLook: LookSpec = [
  looks(notification(), "border-top-left-radius", "1.5rem"),
  looks(notification(), "padding-top", "0.75rem"),
  looks(notification(), "padding-bottom", "0.75rem"),
  looks(notification({ icon: "i" }), "padding-inline-start", "1rem"),
  looks(notification(), "font-size", "0.875rem", undefined, { at: title }),
  looks(notification(), "font-weight", "500", undefined, { at: title }),
  looks(notification(), "font-size", "0.875rem", undefined, { at: description }),
  looks(notification({ icon: "i" }), "width", "1.5rem", undefined, { at: { part: "icon" } }),
  looks(withAction, "height", "2.5rem", undefined, phone),
  looks(withAction, "height", "2.25rem", undefined, wide),
  looks(withAction, "font-size", "0.875rem", undefined, { at: action }),
  looks(withAction, "font-weight", "500", undefined, { at: action }),
  ...schemes.flatMap((scheme) => {
    const {
      overlay,
      overlayShadow,
      foreground,
      muted,
      border,
      neutral,
      accent,
      accentForeground,
      soft,
      softForeground,
    } = visualReference[scheme];
    const softText = mix(accent, softForeground[0], foreground, softForeground[1]);
    const icon = { scheme, at: { part: "icon" } } as const;
    return [
      looks(notification(), "background-color", overlay, undefined, { scheme }),
      looks(notification(), "box-shadow", overlayShadow, undefined, { scheme }),
      looks(notification({ icon: "i" }), "color", accentForeground, undefined, icon),
      looks(
        notification({ icon: "i", variant: "light" }),
        "background-color",
        mix(accent, soft, "transparent"),
        undefined,
        icon,
      ),
      looks(notification({ icon: "i", variant: "light" }), "color", softText, undefined, icon),
      looks(
        notification({ icon: "i", variant: "transparent" }),
        "color",
        softText,
        undefined,
        icon,
      ),
      looks(notification(), "color", muted, undefined, { scheme, at: { part: "closeButton" } }),
      looks(notification(), "color", foreground, undefined, { scheme, at: title }),
      looks(notification(), "color", muted, undefined, { scheme, at: description }),
      looks(notification({ title: undefined }), "color", foreground, undefined, {
        scheme,
        at: description,
      }),
      looks(withAction, "background-color", raised[scheme].background, undefined, {
        scheme,
        at: action,
      }),
      looks(withAction, "background-color", raised[scheme].hover, undefined, {
        scheme,
        state: "hover",
        at: action,
      }),
      looks(withAction, "color", foreground, undefined, { scheme, at: action }),
      looks(notification({ withBorder: true }), "border-top-color", border, undefined, { scheme }),
      looks(notification({ icon: "i" }), "background-color", accent, undefined, {
        scheme,
        at: { part: "icon" },
      }),
      looks(notification(), "background-color", neutral, undefined, {
        scheme,
        state: "hover",
        at: { part: "closeButton" },
      }),
    ];
  }),
];
