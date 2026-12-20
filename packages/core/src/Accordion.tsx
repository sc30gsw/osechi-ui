import { createUncontrolled } from "@osechi/primitives";
import { createEffect, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  type AccordionCarriedPart,
  type AccordionChevronPosition,
  AccordionContext,
  type AccordionHeadingOrder,
  type AccordionVariant,
} from "#/src/accordion-context.ts";
import { createEnv } from "#/src/env.ts";
import { acceptsTheRequest } from "#/src/accordion-request.ts";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { AccordionControl } from "#/src/AccordionControl.tsx";
import { AccordionItem } from "#/src/AccordionItem.tsx";
import { AccordionPanel } from "#/src/AccordionPanel.tsx";
import { accordionVariables } from "#/src/Accordion.variables.ts";
import { accordionRadius } from "#/src/accordion-shape.stylex.ts";
import { accordion, createAccordionController, createBehaviour } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  markChevronFill,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stepPastDisabled } from "#/src/roving-step.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const contained = '[data-variant="contained"]';

const styles = stylex.create({
  root: {
    backgroundColor: {
      default: "transparent",
      [contained]: tokens["--osechi-color-surface"],
    },
    borderRadius: {
      default: 0,
      [contained]: accordionRadius.card,
    },
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    overflow: {
      default: "visible",
      [contained]: "clip",
    },
    width: "100%",
  },
});

type AccordionValueProps =
  | {
      /** Lets any number of items be open, the value then listing theirs; otherwise the value is the open item's, or `null`. */
      multiple?: false;
      value?: string | null;
      defaultValue?: string | null;
      onChange?: (value: string | null) => void;
    }
  | {
      multiple: true;
      value?: string[];
      defaultValue?: string[];
      onChange?: (value: string[]) => void;
    };

export type AccordionProps = ElementProps<
  "div",
  typeof styles,
  AccordionValueProps & {
    /** ArrowDown past the last control goes to the first, and ArrowUp past the first to the last. */
    loop?: boolean;
    /** Milliseconds for the panels and the chevron; unless given, 200 for the panels and 250 for the chevron. Under `prefers-reduced-motion: reduce` they change at once. */
    transitionDuration?: number;
    disableChevronRotation?: boolean;
    /** With one item open at most, a press on the open item keeps it open. Ignored with `multiple`. */
    disableCollapse?: boolean;
    chevronPosition?: AccordionChevronPosition;
    chevronSize?: VariableProp<typeof accordionVariables, "accordion-chevron-size">;
    /** The size of the default chevron; ignored when `chevron` draws something. */
    chevronIconSize?: number | string;
    /** Wraps each control in a heading of this level. */
    order?: AccordionHeadingOrder;
    /** Every control's chevron in place of the default one: text, a number, or a function Accordion calls when a control uses this chevron. The default one is drawn when the given value, or the function's result, is `undefined`, `null`, `true`, `false`, an empty string, or a list in which no item draws a chevron. */
    chevron?: string | number | boolean | null | (() => JSX.Element);
    radius?: VariableProp<typeof accordionVariables, "accordion-radius">;
    /** Keeps a closed panel's content in the document; `false` removes it once the panel has closed. */
    keepMounted?: boolean;
    /** How kept content of a closed panel is hidden: `activity` by the `hidden` attribute, `display-none` also by `display: none` in its style. */
    keepMountedMode?: KeepMountedMode;
    variant?: AccordionVariant;
  },
  AccordionCarriedPart
>;

type OpenValue = string | null | readonly string[];

const defaults = defaultsOf<AccordionProps>(accordionVariables)({
  loop: true,
  disableChevronRotation: false,
  disableCollapse: false,
  chevronPosition: "right",
  chevronIconSize: 16,
  keepMounted: true,
  keepMountedMode: "activity",
  variant: "default",
});

const controlSelector = "[data-accordion-control]";
const rootSelector = "[data-accordion]";

function controlsBeside(current: HTMLElement): HTMLElement[] {
  const accordionRoot = current.closest(rootSelector);
  if (accordionRoot === null) return [];
  return [...accordionRoot.querySelectorAll<HTMLElement>(controlSelector)].filter(
    (each) => each.closest(rootSelector) === accordionRoot,
  );
}

function openListOf(value: OpenValue): string[] {
  if (value === null) return [];
  return typeof value === "string" ? [value] : [...value];
}

function milliseconds(duration: number | undefined): string | undefined {
  return duration !== undefined && Number.isFinite(duration) && duration >= 0
    ? `${duration}ms`
    : undefined;
}

export function Accordion(rawProps: AccordionProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const multiple = () => props.multiple === true;
  const [value, setValue] = createUncontrolled<OpenValue>({
    value: () => props.value,
    defaultValue: () => props.defaultValue,
    finalValue: () => (multiple() ? [] : null),
    onChange: (next) => (props.onChange as ((value: OpenValue) => void) | undefined)?.(next),
  });
  const controller = createAccordionController();
  let pushing = false;
  const behaviour = createBehaviour(accordion, () => ({
    defaultValue: untrack(() => openListOf(value())),
    controller,
    multiple: multiple(),
    collapsible: !props.disableCollapse,
    keepMounted: true,
    onValueChange: (next: string[], sdk: { cancel: () => void }) => {
      if (pushing) return;
      if (!acceptsTheRequest(openListOf(value()), next, multiple(), props.disableCollapse)) {
        sdk.cancel();
        return;
      }
      setValue(multiple() ? next : (next[0] ?? null));
      if (props.value !== undefined) sdk.cancel();
    },
  }));
  const onKeyDown = (event: KeyboardEvent & { currentTarget: HTMLElement }) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const controls = controlsBeside(event.currentTarget);
    const step = stepPastDisabled(
      controls.map((each) => each.matches(":disabled")),
      controls.indexOf(event.currentTarget),
      event.key,
      { vertical: true, rightToLeft: false, loop: props.loop },
      "everyMove",
    );
    if (!step.handled) return;
    event.preventDefault();
    controls[step.to]?.focus();
  };
  createEffect(
    () => openListOf(value()),
    (open) => {
      pushing = true;
      controller.setValue(open);
      pushing = false;
    },
    { defer: true },
  );
  const env = createEnv();
  const { root } = behaviour.bind(
    createParts(accordionVariables, styles, props, {
      variables: {
        "accordion-chevron-size": "chevronSize",
        "accordion-radius": "radius",
        "accordion-transition-duration": (given) =>
          env() === "test" ? "0ms" : milliseconds(given.transitionDuration),
      },
      mod: () => ({ accordion: true, variant: props.variant }),
      keep: [
        "multiple",
        "value",
        "defaultValue",
        "onChange",
        "loop",
        "transitionDuration",
        "disableChevronRotation",
        "disableCollapse",
        "chevronPosition",
        "chevronIconSize",
        "order",
        "chevron",
        "keepMounted",
        "keepMountedMode",
        "variant",
        "children",
      ],
    }),
    { root: { slot: "root" } },
  );
  return (
    <div {...root}>
      <AccordionContext
        value={{
          behaviour,
          isOpen: (item) => openListOf(value()).includes(item),
          baseId: () => (typeof props.id === "string" ? props.id : undefined),
          variant: () => props.variant,
          chevronPosition: () => props.chevronPosition,
          disableChevronRotation: () => props.disableChevronRotation,
          order: () => props.order,
          chevron: () => {
            const given = props.chevron;
            const made = typeof given === "function" ? given() : given;
            return rendersSomething(made) ? (
              made
            ) : (
              <AccordionChevron size={props.chevronIconSize} />
            );
          },
          keepMounted: () => props.keepMounted,
          keepMountedMode: () => props.keepMountedMode,
          onKeyDown,
          carried: carrierOf("Accordion", props, theme, { passesUnstyled: false }),
        }}
      >
        {props.children}
      </AccordionContext>
    </div>
  );
}

Accordion.Item = AccordionItem;
Accordion.Control = AccordionControl;
Accordion.Panel = AccordionPanel;
Accordion.Chevron = AccordionChevron;

Accordion.extend = extend<AccordionProps>;
markChevronFill(Accordion);
Accordion.withProps = withProps(Accordion);
