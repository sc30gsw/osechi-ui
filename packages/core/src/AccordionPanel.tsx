import * as stylex from "@stylexjs/stylex";
import {
  createEffect,
  createMemo,
  createSignal,
  onCleanup,
  onSettled,
  Show,
  untrack,
} from "solid-js";
import { useAccordion, useAccordionItem } from "#/src/accordion-context.ts";
import { afterTransitions } from "#/src/after-transitions.ts";
import {
  atRest,
  type CollapseMotion,
  isSettledBy,
  motionAfter,
  reportsEnd,
} from "#/src/collapse-states.ts";
import { growToContent } from "#/src/grow-to-content.ts";
import { partId } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    overflow: "clip",
    overflowWrap: "break-word",
  },
  content: {
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: tokens["--osechi-line-height-sm"],
    paddingBlockEnd: tokens["--osechi-spacing-md"],
    paddingBlockStart: 0,
    paddingInline: tokens["--osechi-spacing-md"],
  },
});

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
  }
>;

type ItemMotion = CollapseMotion & { readonly item: string };

function itemMotionAfter(last: ItemMotion | undefined, item: string, open: boolean): ItemMotion {
  const before = last?.item === item ? last : undefined;
  const motion = motionAfter(before, open);
  return motion === before ? before : { ...motion, item };
}

const defaults = defaultsOf<AccordionPanelProps>("AccordionPanel")({});

export function AccordionPanel(rawProps: AccordionPanelProps) {
  const props = withDefaults(defaults, rawProps);
  const accordion = useAccordion("Accordion.Panel");
  const item = useAccordionItem("Accordion.Panel");
  const open = createMemo(() => accordion.isOpen(item.value()));
  const [motion, setMotion] = createSignal<ItemMotion>((last) =>
    itemMotionAfter(last, item.value(), open()),
  );
  let panel: HTMLElement | undefined;
  let removed = false;
  onCleanup(() => (removed = true));
  const settle = (settled: boolean) => {
    const change = untrack(motion);
    if (!isSettledBy(change, settled)) return;
    afterTransitions(panel, () => {
      if (!reportsEnd(untrack(motion), change, removed)) return;
      setMotion({ item: change.item, ...atRest(change) });
      untrack(() => props.onTransitionEnd)?.();
    });
  };
  onSettled(() => item.settle((settled) => queueMicrotask(() => settle(settled))));
  createEffect(
    motion,
    ({ expanded, moving }) => {
      if (!moving) return;
      if (expanded) queueMicrotask(() => growToContent(panel, "--accordion-panel-height"));
      untrack(() => props.onTransitionStart)?.();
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
      keep: ["keepMounted", "keepMountedMode", "onTransitionStart", "onTransitionEnd", "children"],
      own: {
        get id() {
          return partId(accordion.baseId(), "panel", item.value());
        },
      },
      motion: "AccordionPanel",
      mod: () => ({ moving: motion().moving }),
      carried: accordion.carried({ root: "panel", content: "content" }),
      hiddenByStyle: () => keepMounted() && keepMountedMode() === "display-none" && !present(),
      hiddenByAttribute: () => !present(),
    }),
    {
      root: {
        slot: "panel",
        measures: ["--accordion-panel-height", "--accordion-panel-width"],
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
