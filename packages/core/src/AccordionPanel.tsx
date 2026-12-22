import * as stylex from "@stylexjs/stylex";
import { createEffect, createMemo, onCleanup, onSettled, Show, untrack } from "solid-js";
import { useAccordion, useAccordionItem } from "#/src/accordion-context.ts";
import { afterTransitions } from "#/src/after-transitions.ts";
import { partId } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  type ObjectStyled,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    height: {
      default: "var(--accordion-panel-height)",
      ":is([data-starting-style], [data-ending-style])": 0,
    },
    opacity: {
      default: 1,
      ":is(:not([data-open]), [data-starting-style])": 0,
    },
    overflow: "clip",
    overflowWrap: "break-word",
    transitionDuration: {
      default: "var(--accordion-transition-duration, 200ms)",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionProperty: "height, opacity",
    transitionTimingFunction: "ease",
  },
  content: {
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: tokens["--osechi-line-height-sm"],
    paddingBlockEnd: tokens["--osechi-spacing-md"],
    paddingBlockStart: 0,
    paddingInline: tokens["--osechi-spacing-md"],
  },
});

function growToContent(panel: HTMLElement | undefined): void {
  if (!panel?.hasAttribute("data-starting-style")) return;
  panel.style.setProperty("--accordion-panel-height", `${panel.scrollHeight}px`);
}

export type AccordionPanelProps = ElementProps<
  "div",
  typeof styles,
  {
    /** In place of the `Accordion`'s: keeps the content in the document while the panel is closed. */
    keepMounted?: boolean;
    /** In place of the `Accordion`'s: how kept content is hidden while the panel is closed. */
    keepMountedMode?: KeepMountedMode;
    /** Called once each time the item opens or closes. */
    onTransitionStart?: () => void;
    /** Called once the panel has opened or closed, after its transition. A change interrupted by another reports no end. */
    onTransitionEnd?: () => void;
  } & ObjectStyled
>;

const defaults = defaultsOf<AccordionPanelProps>("AccordionPanel")({});

export function AccordionPanel(rawProps: AccordionPanelProps) {
  const props = withDefaults(defaults, rawProps);
  const accordion = useAccordion("Accordion.Panel");
  const item = useAccordionItem("Accordion.Panel");
  const open = createMemo(() => accordion.isOpen(item.value()));
  let announced = untrack(open);
  let changingTo: boolean | undefined;
  let panel: HTMLElement | undefined;
  onCleanup(() => (changingTo = undefined));
  const announce = (opening: boolean) => {
    announced = opening;
    changingTo = opening;
    untrack(() => props.onTransitionStart)?.();
  };
  onSettled(() =>
    item.settle((settled) => {
      if (settled !== announced) announce(settled);
      if (settled !== changingTo) return;
      afterTransitions(panel, () => {
        if (settled !== changingTo) return;
        changingTo = undefined;
        untrack(() => props.onTransitionEnd)?.();
      });
    }),
  );
  createEffect(
    open,
    (opening) => {
      if (opening) growToContent(panel);
      if (opening !== announced) announce(opening);
    },
    { defer: true },
  );
  const keepMounted = () => props.keepMounted ?? accordion.keepMounted();
  const keepMountedMode = () => props.keepMountedMode ?? accordion.keepMountedMode();
  const shown = () =>
    accordion.behaviour.present("panel", () => ({ value: item.value(), keepMounted: false }));
  const present = () => open() || shown();
  const { root, part } = accordion.behaviour.bind(
    createParts("AccordionPanel", styles, props, {
      keep: [
        "keepMounted",
        "keepMountedMode",
        "onTransitionStart",
        "onTransitionEnd",
        "style",
        "children",
      ],
      own: {
        get id() {
          return partId(accordion.baseId(), "panel", item.value());
        },
      },
      sdkWritesStyle: true,
      carried: accordion.carried({ root: "panel", content: "content" }),
      hiddenByStyle: () => keepMounted() && keepMountedMode() === "display-none" && !present(),
    }),
    {
      root: {
        slot: "panel",
        own: { ref: (element: HTMLElement) => (panel = element) },
        props: () => ({ value: item.value(), keepMounted: true }),
      },
    },
  );
  return (
    <div {...root}>
      <Show when={keepMounted() || present()}>
        <div {...part("content")}>{props.children}</div>
      </Show>
    </div>
  );
}

AccordionPanel.extend = extend<AccordionPanelProps>;
AccordionPanel.withProps = withProps(AccordionPanel);
