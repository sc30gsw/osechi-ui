import { looks, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { Children, LookSpec, Props } from "#/spec/format.ts";
import {
  mix,
  schemes,
  separatorReference,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const toggle = (props: Props = {}) => unbuilt("Toolbar.Toggle", props, "B");
const toolbar = (props: Props = {}, children: Children = [toggle()]) =>
  unbuilt("Toolbar", { "aria-label": "Text", ...props }, children);
const active = (props: Props = {}) =>
  toolbar({ "aria-label": "Active", ...props }, [toggle({ active: true })]);
const joined = unbuilt("Toolbar", { "aria-label": "Text" }, [
  unbuilt("Toolbar.Group", { "aria-label": "Style" }, [toggle()]),
]);
const divided = toolbar({}, [toggle(), unbuilt("Toolbar.Divider", {}), toggle()]);

const { salmon } = testColours;

const at = { of: "Toolbar.Toggle", part: "root" } as const;
const divider = { of: "Toolbar.Divider", part: "root" } as const;

const sizes = [
  [undefined, "2.5rem", "2.25rem"],
  ["xs", "2.25rem", "2rem"],
  ["md", "2.75rem", "2.5rem"],
  ["lg", "3rem", "2.75rem"],
  ["xl", "3.5rem", "3.25rem"],
] as const;

export const toolbarLook: LookSpec = [
  ...schemes.flatMap((scheme) => {
    const tokens = visualReference[scheme];
    return [
      looks(toolbar(), "background-color", tokens.neutral, undefined, { at, scheme }),
      looks(toolbar(), "color", tokens.foreground, undefined, { at, scheme }),
      looks(active(), "background-color", tokens.accent, undefined, { at, scheme }),
      looks(active(), "color", tokens.accentForeground, undefined, { at, scheme }),
      looks(
        active(),
        "background-color",
        mix(tokens.accent, 90, tokens.accentForeground, 10),
        undefined,
        { at, scheme, state: "hover" },
      ),
      looks(
        active({ variant: "light" }),
        "background-color",
        mix(tokens.accent, tokens.soft, "transparent"),
        undefined,
        { at, scheme },
      ),
      looks(divided, "border-left-color", separatorReference.color[scheme], undefined, {
        at: divider,
        scheme,
      }),
      looks(toolbar(), "outline-color", tokens.accent, undefined, {
        at,
        scheme,
        state: "focus-visible",
      }),
    ];
  }),
  ...sizes.flatMap(([size, onAPhone, fromMd]) => [
    looks(toolbar({ size }), "height", onAPhone, undefined, { at, media: { width: "narrow" } }),
    looks(toolbar({ size }), "width", fromMd, undefined, { at, media: { width: "md" } }),
  ]),
  looks(toolbar(), "border-top-left-radius", "1.5rem"),
  looks(toolbar(), "border-top-left-radius", "1.25rem", undefined, { at }),
  looks(toolbar(), "padding-top", "0.25rem"),
  looks(toolbar(), "column-gap", "0.5rem"),
  looks(toolbar(), "border-top-width", "1px"),
  looks(divided, "border-left-width", separatorReference.thickness, undefined, { at: divider }),
  looks(toolbar(), "font-size", "0.875rem", undefined, { at }),
  looks(toolbar({ size: "lg" }), "font-size", "1.125rem", undefined, { at }),
  looks(toolbar({}, [toggle({ disabled: true })]), "opacity", statuses.disabledOpacity, undefined, {
    at,
  }),
  looks(toolbar(), "transform", statuses.pressedScale, undefined, { at, state: "pressed" }),
  looks(toolbar({ size: "xs" }), "transform", "scale(0.98)", undefined, { at, state: "pressed" }),
  looks(toolbar({ size: "md" }), "transform", "scale(0.96)", undefined, { at, state: "pressed" }),
  looks(
    active({ styles: { root: { "--toolbar-toggle-active-hover": salmon } } }),
    "background-color",
    salmon,
    undefined,
    { at, state: "hover" },
  ),
  looks(joined, "transform", "none", undefined, { at, state: "pressed" }),
  looks(toolbar(), "transition-property", "none", undefined, {
    at,
    media: { reducedMotion: true },
  }),
];
