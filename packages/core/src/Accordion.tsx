import { createEffect, createMemo, untrack } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import {
  type AccordionCarriedPart,
  type AccordionChevronPosition,
  AccordionContext,
  type AccordionHeadingOrder,
  type AccordionVariant,
} from "#/src/accordion-context.ts";
import { callEach } from "#/src/call-each.ts";
import { isUserPress } from "#/src/shown-value.ts";
import { type AnyAccordionController, stateOf } from "#/src/create-accordion.ts";
import {
  type AccordionStateOptions,
  createAccordionState,
  openListOf,
} from "#/src/create-accordion-state.ts";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { AccordionControl } from "#/src/AccordionControl.tsx";
import { AccordionItem } from "#/src/AccordionItem.tsx";
import { AccordionPanel } from "#/src/AccordionPanel.tsx";
import { accordionVariables } from "#/src/Accordion.variables.ts";
import { accordionRadius } from "#/src/accordion-shape.stylex.ts";
import { accordion, createAccordionController, createBehaviour } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import { createPanelDuration, writtenDuration } from "#/src/panel-duration.ts";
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
import { stepOverDisabled } from "#/src/step-over-disabled.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { useTheme } from "#/src/theme-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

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
    /** What `createAccordion` returned, to open and close the items from outside. It holds which are open, so `multiple`, `value`, `defaultValue`, `onChange` and `disableCollapse` given here do nothing. */
    controller?: AnyAccordionController | null;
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
    /** Every control's chevron in place of the default one: text, a number, or a function Accordion calls when a control uses this chevron. `null`, given or returned, draws none. The default one is drawn when the given value, or the function's result, is `undefined`, `true`, `false`, an empty string, or a list in which no item draws a chevron. */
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

function changedInNewest(
  held: readonly string[],
  newest: readonly string[],
  next: readonly string[],
): string[] {
  const kept = newest.filter((item) => next.includes(item) || !held.includes(item));
  const opened = next.filter((item) => !held.includes(item) && !newest.includes(item));
  return [...kept, ...opened];
}

const rootVariables = rootVariablesOf(accordionVariables, defaults, {
  variables: {
    "accordion-chevron-size": "chevronSize",
    "accordion-radius": "radius",
    "accordion-transition-duration": (given) => writtenDuration(given.transitionDuration),
  },
});

export function Accordion(rawProps: AccordionProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const own = createAccordionState(props as AccordionStateOptions);
  const state = createMemo(() => (props.controller ? stateOf(props.controller) : own));
  const value = () => state().value();
  const controller = createAccordionController();
  let pushing = false;
  let onceSettled: (() => void)[] | undefined;
  const requestOnceSettled = (theSdkHears: () => void) => {
    const requests: (() => void)[] = [];
    const outer = onceSettled;
    onceSettled = requests;
    try {
      theSdkHears();
    } finally {
      onceSettled = outer;
    }
    callEach(requests);
  };
  const behaviour = createBehaviour(accordion, () => ({
    defaultValue: untrack(() => openListOf(value())),
    controller,
    multiple: state().multiple(),
    collapsible: !state().disableCollapse(),
    keepMounted: true,
    onValueChange: (next: string[], sdk: { cancel: () => void }) => {
      if (pushing) return;
      const { accepts, askForItems, askForItemsOnceSettled, controlled, multiple, newest } =
        state();
      const isControlled = controlled();
      const open = multiple()
        ? changedInNewest(controller.getValue(), openListOf(newest()), next)
        : next;
      if (!accepts(open)) {
        sdk.cancel();
        return;
      }
      if (!isControlled && onceSettled !== undefined && isUserPress()) {
        onceSettled.push(() => askForItemsOnceSettled(open));
        return;
      }
      askForItems(open);
      if (isControlled) sdk.cancel();
    },
  }));
  const steps = stepOverDisabled({
    items: controlSelector,
    loop: () => props.loop,
    claims: () => "everyMove",
    disabled: ":disabled",
    itemsOf: controlsBeside,
    layoutOf: () => ({ vertical: true, rightToLeft: false }),
    leavePrevented: false,
  });
  createEffect(
    () => [openListOf(value()), state().answered()] as const,
    ([open]) => {
      pushing = true;
      controller.setValue(open);
      pushing = false;
    },
    { defer: true },
  );
  const panelDuration = createPanelDuration();
  const { root } = behaviour.bind(
    createParts(accordionVariables, styles, props, {
      variables: {
        ...rootVariables.variables,
        "accordion-transition-duration": (given) => panelDuration(given.transitionDuration),
      },
      mod: () => ({ accordion: true, variant: props.variant }),
      keep: [
        "controller",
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
  const givenChevron = createMemo(() => props.chevron);
  return (
    <div {...root}>
      <AccordionContext
        value={{
          behaviour,
          state,
          isOpen: (item) => openListOf(value()).includes(item),
          baseId: () => (typeof props.id === "string" ? props.id : undefined),
          variant: () => props.variant,
          chevronPosition: () => props.chevronPosition,
          disableChevronRotation: () => props.disableChevronRotation,
          order: () => props.order,
          chevron: () => {
            const given = givenChevron();
            const made = typeof given === "function" ? given() : given;
            if (made === null) return null;
            return rendersSomething(made) ? (
              made
            ) : (
              <AccordionChevron size={props.chevronIconSize} />
            );
          },
          keepMounted: () => props.keepMounted,
          keepMountedMode: () => props.keepMountedMode,
          onKeyDown: steps.onKeyDown,
          requestOnceSettled,
          carried: carrierOf("Accordion", props, theme, { passesUnstyled: true }),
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

Accordion.varsResolver = varsResolverOf(accordionVariables, defaults, rootVariables);
Accordion.extend = extend<AccordionProps>;
markChevronFill(Accordion);
Accordion.withProps = withProps(Accordion);
