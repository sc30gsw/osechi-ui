import * as stylex from "@stylexjs/stylex";
import { iconBox } from "#/src/headless-look.ts";
import { children, Show } from "solid-js";
import { accordionChevronVariables } from "#/src/AccordionChevron.variables.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import type { VariableProp } from "#/src/style-props.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    height: "var(--accordion-chevron-icon-size, 1rem)",
    justifyContent: "center",
    width: "var(--accordion-chevron-icon-size, 1rem)",
  },
});

export type AccordionChevronProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The width and the height; 16 unless given. */
    size?: VariableProp<typeof accordionChevronVariables, "accordion-chevron-icon-size">;
  }
>;

const defaults = defaultsOf<AccordionChevronProps>(accordionChevronVariables)({});

export function AccordionChevron(rawProps: AccordionChevronProps) {
  const props = withDefaults(defaults, rawProps);
  const { root } = createParts(accordionChevronVariables, styles, props, {
    variables: { "accordion-chevron-icon-size": "size" },
    keep: ["children"],
  });
  const glyph = children(() => props.children);
  return (
    <span {...root}>
      <Show
        when={rendersSomething(glyph())}
        fallback={
          <svg {...iconBox("100%")} viewBox="0 0 15 15" fill="none" aria-hidden="true">
            <path
              d="M3.135 6.158a.5.5 0 0 1 .707-.023L7.5 9.565l3.658-3.43a.5.5 0 0 1 .684.73l-4 3.75a.5.5 0 0 1-.684 0l-4-3.75a.5.5 0 0 1-.023-.707Z"
              fill="currentColor"
              fill-rule="evenodd"
              clip-rule="evenodd"
            />
          </svg>
        }
      >
        {glyph()}
      </Show>
    </span>
  );
}

AccordionChevron.extend = extend<AccordionChevronProps>;
AccordionChevron.withProps = withProps(AccordionChevron);
