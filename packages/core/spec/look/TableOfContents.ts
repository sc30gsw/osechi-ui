import { looks, unbuilt } from "#/spec/fixtures.ts";
import {
  type LookEntry,
  type LookProperty,
  type LookSpec,
  type Props,
  type State,
  stillLoading,
} from "#/spec/format.ts";
import {
  mix,
  motion,
  schemes,
  separatorReference,
  statuses,
  visualReference,
} from "#/spec/look/reference.ts";

const resting = (props: Props = {}) =>
  unbuilt("TableOfContents", {
    initialData: [{ depth: 1, value: "Guide", id: "guide" }],
    scrollSpyOptions: stillLoading,
    ...props,
  });

const active = (props: Props = {}) =>
  unbuilt("TableOfContents", {
    scrollSpyOptions: { selector: "body", getDepth: () => 1, getValue: () => "Guide" },
    ...props,
  });

const row = resting();
const rail = active();
const light = active({ variant: "light" });
const filled = active({ variant: "filled" });
const plain = active({ variant: "none" });
const restingPlain = resting({ variant: "none" });
const disabled = resting({ getControlProps: () => ({ children: "Guide", disabled: true }) });

const at = { part: "control" } as const;

const colourEntries = schemes.flatMap((scheme): LookEntry[] => {
  const tokens = visualReference[scheme];
  const on = (
    given: ReturnType<typeof resting>,
    property: LookProperty,
    value: string,
    state?: State,
  ) => looks(given, property, value, undefined, { scheme, at, ...(state && { state }) });
  const [accentShare, foregroundShare] = tokens.softForeground;
  const pressed = mix(tokens.neutral, 96, tokens.neutralForeground, 4);
  const separator = separatorReference.color[scheme].replace("286.033", "286.03");
  const soft = mix(tokens.accent, tokens.soft, "transparent");
  const softHover = mix(tokens.accent, tokens.softHover, "transparent");
  return [
    on(row, "background-color", "transparent"),
    on(row, "color", tokens.foreground),
    on(row, "background-color", tokens.neutral, "hover"),
    on(row, "background-color", pressed, "pressed"),
    on(disabled, "background-color", "transparent", "hover"),
    on(disabled, "background-color", "transparent", "pressed"),
    on(rail, "background-color", tokens.neutral),
    on(rail, "background-color", pressed, "hover"),
    on(rail, "background-color", pressed, "pressed"),
    on(rail, "color", tokens.foreground),
    looks(rail, "background-color", tokens.accent, undefined, { scheme, at, pseudo: "::before" }),
    looks(
      row,
      "background-image",
      `linear-gradient(to right, ${separator} 0.0625rem, transparent 0px)`,
      undefined,
      {
        scheme,
      },
    ),
    on(light, "background-color", soft),
    on(light, "background-color", softHover, "hover"),
    on(light, "background-color", softHover, "pressed"),
    on(light, "color", mix(tokens.accent, accentShare, tokens.foreground, foregroundShare)),
    on(filled, "background-color", tokens.accent),
    on(filled, "color", tokens.accentForeground),
    on(plain, "background-color", "transparent"),
    on(plain, "background-color", "transparent", "hover"),
    on(plain, "color", tokens.foreground),
    on(restingPlain, "background-color", "transparent", "hover"),
    on(restingPlain, "background-color", "transparent", "pressed"),
    on(row, "outline-color", tokens.accent, "focus-visible"),
    on(row, "outline-width", statuses.focusRingWidth, "focus-visible"),
    on(row, "outline-offset", statuses.focusRingOffset, "focus-visible"),
  ];
});

export const tableOfContentsLook: LookSpec = [
  ...colourEntries,
  looks(row, "font-size", "0.875rem", undefined, { at }),
  looks(row, "font-weight", "500", undefined, { at }),
  looks(row, "height", "1.875rem", undefined, { at }),
  looks(row, "border-start-end-radius", "1rem", undefined, { at }),
  looks(row, "transform", "scale(0.98)", undefined, { at, state: "pressed" }),
  looks(plain, "transform", "scale(0.98)", undefined, { at, state: "pressed" }),
  looks(disabled, "transform", "none", undefined, { at, state: "pressed" }),
  looks(row, "transition-property", "transform, background-color", undefined, { at }),
  looks(row, "transition-duration", `${motion.press}, ${motion.colour}`, undefined, { at }),
  looks(row, "transition-property", "none", undefined, { at, media: { reducedMotion: true } }),
];
