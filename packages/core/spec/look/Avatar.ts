import { looks } from "#/spec/fixtures.ts";
import type { LookSpec, LookFixture, Props } from "#/spec/format.ts";
import { mix, schemes, statuses, visualReference } from "#/spec/look/reference.ts";

const placeholder = { part: "placeholder" } as const;

const avatar = (props: Props = {}): LookFixture => ({
  component: "Avatar",
  unbuilt: { name: "Ada", ...props },
});

const link = avatar({ component: "a", href: "#ada" });

const pair: LookFixture = { component: "AvatarGroup", unbuilt: {}, children: [avatar(), avatar()] };

const transparentPixel =
  "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";

const sizes = {
  xs: ["1.5rem", "0.625rem"],
  sm: ["2rem", "0.75rem"],
  md: ["2.5rem", "0.875rem"],
  lg: ["3rem", "1rem"],
  xl: ["3.5rem", "1.125rem"],
} as const;

export const avatarLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    const at = { at: placeholder, scheme };
    const soft = avatar({ color: "blue" });
    const softText = mix(
      tokens.accent,
      tokens.softForeground[0],
      tokens.foreground,
      tokens.softForeground[1],
    );
    return [
      looks(avatar(), "background-color", tokens.neutral, undefined, at),
      looks(avatar(), "color", tokens.neutralForeground, undefined, at),
      looks(
        soft,
        "background-color",
        mix(tokens.accent, tokens.soft, "transparent"),
        undefined,
        at,
      ),
      looks(soft, "color", softText, undefined, at),
      looks(
        avatar({ src: transparentPixel, alt: "Ada" }),
        "background-color",
        tokens.neutral,
        undefined,
        { at: { part: "image" }, scheme },
      ),
      looks(pair, "background-color", tokens.background, undefined, {
        at: { of: "Avatar", part: "root" },
        scheme,
      }),
      ...(
        [
          ["outline-style", "solid"],
          ["outline-width", statuses.focusRingWidth],
          ["outline-offset", statuses.focusRingOffset],
          ["outline-color", tokens.accent],
        ] as const
      ).map(([property, value]) =>
        looks(link, property, value, undefined, { scheme, state: "focus-visible" }),
      ),
    ];
  }),
  ...Object.entries(sizes).flatMap(([size, [length, fontSize]]) => [
    looks(avatar({ size }), "width", length),
    looks(avatar({ size }), "height", length),
    looks(avatar({ size }), "font-size", fontSize, undefined, { at: placeholder }),
  ]),
  looks(avatar(), "width", sizes.md[0]),
  looks(avatar(), "font-size", sizes.md[1], undefined, { at: placeholder }),
  looks(avatar(), "font-weight", "500", undefined, { at: placeholder }),
  looks(avatar(), "border-top-left-radius", "9999px"),
  looks(avatar(), "box-shadow", "none"),
  looks(pair, "box-shadow", `0 0 0 2px ${visualReference.light.background}`, undefined, {
    at: { of: "Avatar", part: "root" },
    scheme: "light",
  }),
  looks(link, "outline-style", "none"),
  looks(link, "transform", statuses.pressedScale, undefined, { state: "pressed" }),
  looks(avatar(), "transform", "none", undefined, { state: "pressed" }),
];
