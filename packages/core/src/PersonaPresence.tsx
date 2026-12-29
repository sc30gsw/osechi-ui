import * as stylex from "@stylexjs/stylex";
import { Show } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { usePersona } from "#/src/persona-context.ts";
import {
  labelsIn,
  type PersonaPresenceLabels,
  type PersonaPresenceValue,
  presenceLabel,
  shownPresence,
} from "#/src/persona-presence.ts";
import { PlacedInPersona } from "#/src/placed-in-persona.tsx";
import { PresenceGlyph } from "#/src/presence-glyph.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { themeEntryOf } from "#/src/theme-entry.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const pulse = stylex.keyframes({
  from: { opacity: 0.6, transform: "scale(1)" },
  to: { opacity: 0, transform: "scale(2.4)" },
});

const overTheAvatar = "[data-persona-avatar] > *";
const beforeTheText = '[data-text-position]:not([data-text-position="before"]) > *';
const besideTheText = '[data-presence-only]:not([data-text-position="below"]) > *';
const middleOnTheEdge =
  "calc(var(--persona-presence-offset, min(14.6%, var(--persona-radius) * 0.293)) - var(--persona-presence-size) / 2)";
const line = "inset 0 0 0 0.125rem var(--persona-presence-color)";
const gap = `0 0 0 0.125rem var(--persona-presence-ring-color)`;

const styles = stylex.create({
  root: {
    "--persona-presence-color": {
      default: tokens["--osechi-color-gray-5"],
      '[data-status="available"]': tokens["--osechi-color-green-6"],
      '[data-status="away"]': tokens["--osechi-color-yellow-6"],
      ':is([data-status="busy"], [data-status="do-not-disturb"], [data-status="blocked"])':
        tokens["--osechi-color-red-6"],
      '[data-status="out-of-office"]': tokens["--osechi-color-grape-6"],
    },
    "--persona-presence-ring-color": tokens["--osechi-color-body"],
    alignItems: "center",
    backgroundColor: {
      default: "var(--persona-presence-color)",
      '[data-variant="outline"]': "var(--persona-presence-ring-color)",
    },
    borderRadius: "9999px",
    bottom: { default: null, [`:is(${overTheAvatar})`]: middleOnTheEdge },
    boxShadow: {
      default: null,
      '[data-variant="outline"]': line,
      [`:is(${overTheAvatar})`]: {
        default: gap,
        '[data-variant="outline"]': `${line}, ${gap}`,
      },
    },
    boxSizing: "border-box",
    color: {
      default: tokens["--osechi-color-red-contrast"],
      '[data-variant="outline"]': "var(--persona-presence-color)",
    },
    display: "inline-flex",
    flexShrink: 0,
    height: "var(--persona-presence-size)",
    insetInlineEnd: { default: null, [`:is(${overTheAvatar})`]: middleOnTheEdge },
    isolation: "isolate",
    justifyContent: "center",
    marginBlockStart: {
      default: null,
      [`:is(${besideTheText})`]:
        "calc((var(--persona-primary-fz) * var(--persona-line-height) - var(--persona-presence-size)) / 2)",
    },
    order: { default: null, [`:is(${beforeTheText})`]: -1 },
    position: { default: "relative", [`:is(${overTheAvatar})`]: "absolute" },
    width: "var(--persona-presence-size)",
    "::after": {
      animationDuration: "1s",
      animationIterationCount: "infinite",
      animationName: {
        default: pulse,
        "@media (prefers-reduced-motion: reduce)": "none",
      },
      animationTimingFunction: "linear",
      backgroundColor: "var(--persona-presence-color)",
      borderRadius: "inherit",
      content: { default: null, "[data-processing]": '""' },
      inset: 0,
      opacity: { default: null, "@media (prefers-reduced-motion: reduce)": 0 },
      position: "absolute",
      zIndex: -1,
    },
  },
});

export type PersonaPresenceProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The status, or an object with a `status`, `outOfOffice` and `processing`. `none`, or nothing, draws no badge. */
    presence?: PersonaPresenceValue;
    /** The words a screen reader says for each status and for `outOfOffice`. They win over the `labels` of the Persona. An empty string says nothing. */
    labels?: PersonaPresenceLabels;
    children?: never;
  }
>;

const defaults = defaultsOf<PersonaPresenceProps>("PersonaPresence")({});

export function PersonaPresence(rawProps: PersonaPresenceProps) {
  const props = withDefaults(defaults, rawProps);
  const persona = usePersona("Persona.Presence");
  const theme = useTheme();
  const shown = () => shownPresence(props.presence);
  const themeLabels = () =>
    labelsIn(themeEntryOf(theme(), "PersonaPresence").defaultProps["labels"]);
  const words = () => {
    const presence = shown();
    return (
      presence &&
      presenceLabel(presence, {
        ...themeLabels(),
        ...labelsIn(persona.labels()),
        ...labelsIn(rawProps.labels),
      })
    );
  };
  const { root } = createParts("PersonaPresence", styles, props, {
    keep: ["children", "labels", "presence"],
    own: { "aria-hidden": "true" },
    carried: persona.carried({ root: "presence" }),
    mod: () => ({
      status: shown()?.status,
      variant: shown()?.variant,
      processing: shown()?.processing,
    }),
  });
  return (
    <PlacedInPersona place="presence" words={words()}>
      <Show when={shown()}>
        <span {...root}>
          <PresenceGlyph name={shown()?.glyph} />
        </span>
      </Show>
    </PlacedInPersona>
  );
}

PersonaPresence.classes = { root: stableClass("PersonaPresence", "root") };
PersonaPresence.extend = extend<PersonaPresenceProps>;
PersonaPresence.withProps = withProps(PersonaPresence);
