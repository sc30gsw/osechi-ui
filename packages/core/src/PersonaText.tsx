import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { usePersona } from "#/src/persona-context.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import type { PersonaTextLevel } from "#/src/persona-text-level.ts";

const styles = stylex.create({
  root: {
    color: {
      default: tokens["--osechi-color-muted"],
      '[data-level="1"]': tokens["--osechi-color-text"],
    },
    fontFamily: tokens["--osechi-font-family"],
    fontSize: {
      default: "var(--persona-secondary-fz)",
      '[data-level="1"]': "var(--persona-primary-fz)",
    },
    fontWeight: {
      default: tokens["--osechi-font-weight-regular"],
      '[data-level="1"]': tokens["--osechi-font-weight-medium"],
    },
    lineHeight: "var(--persona-line-height)",
    maxWidth: "100%",
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
});

export type PersonaTextProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Which line it is. 1, unless given, looks like the name. 2 to 4 look alike, softer and usually smaller. */
    level?: PersonaTextLevel;
    /** One line, cut with an ellipsis where it does not fit. Plain text is the `title` too, so it can be read in full. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<PersonaTextProps>("PersonaText")({ level: 1 });

export function PersonaText(rawProps: PersonaTextProps) {
  const props = withDefaults(defaults, rawProps);
  const persona = usePersona("Persona.Text");
  const content = children(() => props.children);
  const { root } = createParts("PersonaText", styles, props, {
    keep: ["children", "level"],
    carried: persona.carried({ root: "text" }),
    mod: () => ({ level: props.level }),
  });
  const title = () => {
    const text = content();
    return typeof text === "string" && rendersSomething(text) ? text : undefined;
  };
  return (
    <div title={title()} {...root}>
      {content()}
    </div>
  );
}

PersonaText.classes = { root: stableClass("PersonaText", "root") };
PersonaText.extend = extend<PersonaTextProps>;
PersonaText.withProps = withProps(PersonaText);
