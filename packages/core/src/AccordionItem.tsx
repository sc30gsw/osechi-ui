import * as stylex from "@stylexjs/stylex";
import { createEffect } from "solid-js";
import { AccordionItemContext, useAccordion } from "#/src/accordion-context.ts";
import { notBlank } from "#/src/headless.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { accordionRadius } from "#/src/accordion-shape.stylex.ts";
import { fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const filled = '[data-variant="filled"]';
const separated = '[data-variant="separated"]';

const styles = stylex.create({
  root: {
    "--osechi-input-grey-ground": {
      default: null,
      [`${filled}[data-active]`]: fieldOnASurface.onGrey,
      [separated]: fieldOnASurface.grey,
    },
    backgroundColor: {
      default: "transparent",
      [`${filled}[data-active]`]: tokens["--osechi-color-surface-secondary"],
      [separated]: tokens["--osechi-color-surface"],
    },
    borderBlockEndColor: {
      default: "transparent",
      ':is([data-variant="default"], [data-variant="contained"]):not(:last-child)':
        tokens["--osechi-color-separator"],
    },
    borderBlockEndStyle: "solid",
    borderBlockEndWidth: {
      default: 0,
      ':is([data-variant="default"], [data-variant="contained"]):not(:last-child)': "0.0625rem",
    },
    borderRadius: {
      default: 0,
      [filled]: accordionRadius.card,
      [separated]: accordionRadius.card,
    },
    boxSizing: "border-box",
    marginBlockStart: {
      default: 0,
      [`${separated}:not(:first-child)`]: tokens["--osechi-spacing-xs"],
    },
    overflow: {
      default: "visible",
      [filled]: "clip",
      [separated]: "clip",
    },
    transitionDuration: "150ms",
    transitionProperty: {
      default: "background-color",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
  },
});

export type AccordionItemProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Names the item in the value of the `Accordion`. A blank one throws. */
    value: string;
  }
>;

const defaults = defaultsOf<AccordionItemProps>("AccordionItem")({});

export function AccordionItem(rawProps: AccordionItemProps) {
  const props = withDefaults(defaults, rawProps);
  const accordion = useAccordion("Accordion.Item");
  const value = () => notBlank("Accordion.Item", props.value);
  const settled = new Set<(open: boolean) => void>();
  createEffect(
    () => ({ state: accordion.state(), item: value() }),
    ({ state, item }) => state.addItem(item),
  );
  const { root } = accordion.behaviour.bind(
    createParts("AccordionItem", styles, props, {
      keep: ["value", "children"],
      mod: () => ({
        variant: props.variant ?? accordion.variant(),
        active: accordion.isOpen(value()),
      }),
      carried: accordion.carried({ root: "item" }),
    }),
    {
      root: {
        slot: "item",
        props: () => ({
          value: value(),
          onOpenChangeComplete: (open: boolean) => {
            for (const handler of settled) handler(open);
          },
        }),
      },
    },
  );
  return (
    <div {...root}>
      <AccordionItemContext
        value={{
          value,
          settle: (handler) => {
            settled.add(handler);
            return () => settled.delete(handler);
          },
        }}
      >
        {props.children}
      </AccordionItemContext>
    </div>
  );
}

AccordionItem.extend = extend<AccordionItemProps>;
AccordionItem.withProps = withProps(AccordionItem);
