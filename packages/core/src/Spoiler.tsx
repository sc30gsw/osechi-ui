import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createUniqueId, Show } from "solid-js";
import { createContentHeight } from "#/src/content-height.ts";
import { giveRef } from "#/src/give-ref.ts";
import { collapsible, createBehaviour } from "#/src/headless.ts";
import { Link } from "#/src/Link.tsx";
import { createPanelDuration, writtenDuration } from "#/src/panel-duration.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { createShownValue } from "#/src/shown-value.ts";
import { SpoilerColumn } from "#/src/spoiler-column.tsx";
import { spoilerVariables } from "#/src/Spoiler.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { finger, targetSize } from "#/src/target-size.stylex.ts";
import { textId } from "#/src/text-id.ts";
import { rootVariablesOf, varsResolverOf } from "#/src/vars-resolver.ts";

const fadedEdge = "[data-cut]:not(:focus-within)";

const styles = stylex.create({
  root: { position: "relative" },
  content: {
    display: "flex",
    flexDirection: "column",
    flexShrink: 0,
    maskImage: {
      default: null,
      [fadedEdge]: "linear-gradient(#000 calc(100% - min(1.5rem, 25%)), transparent)",
    },
    overflow: "hidden",
    transitionDuration: "var(--spoiler-transition-duration, 200ms)",
    transitionProperty: {
      default: "max-height",
      "@media (prefers-reduced-motion: reduce)": "none",
    },
    transitionTimingFunction: "ease",
  },
  control: {
    alignSelf: "flex-start",
    minHeight: { default: targetSize.minimum, [finger.media]: targetSize.finger },
    order: 1,
  },
});

export type SpoilerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Names the root. The id of the content follows it, `<id>-region`. */
    id?: string;
    /** The pixels of the content that show while it is collapsed; 100 unless given. The control shows only for content taller than this. */
    maxHeight?: number;
    /** What the control says while the content is collapsed. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    showLabel: JSX.Element;
    /** What the control says while the content is expanded. With `false`, or with `null` where no theme or `withProps` gives one, expanded content shows no control, so a press by the keyboard leaves the focus on the page. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
    hideLabel: JSX.Element;
    /** Takes the control's `button`. */
    controlRef?: ComponentProps<"button">["ref"];
    /** Whether the content is expanded at first, when the app does not hold it in `expanded`. */
    defaultExpanded?: boolean;
    /** Whether the content is expanded, held by the app. */
    expanded?: boolean;
    /** Called with the state that a press on the control asks for. */
    onExpandedChange?: (expanded: boolean) => void;
    /** Milliseconds; 200 unless given. Under `prefers-reduced-motion: reduce` the change is at once. */
    transitionDuration?: number;
    /** The accessible name of the control while the content is collapsed, in place of `showLabel`. */
    showAriaLabel?: string;
    /** The accessible name of the control while the content is expanded, in place of `hideLabel`. */
    hideAriaLabel?: string;
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<SpoilerProps>(spoilerVariables)({
  maxHeight: 100,
  defaultExpanded: false,
});

const rootVariables = rootVariablesOf(spoilerVariables, defaults, {
  variables: {
    "spoiler-transition-duration": ({ transitionDuration }) => writtenDuration(transitionDuration),
  },
});

export function Spoiler(rawProps: SpoilerProps) {
  const props = withDefaults(defaults, rawProps);
  const generatedId = createUniqueId();
  const id = () => textId(props.id) ?? generatedId;
  const contentId = () => `${id()}-region`;
  const [expanded, setExpanded] = createShownValue<boolean>({
    value: () => props.expanded,
    defaultValue: () => props.defaultExpanded,
    finalValue: false,
    onChange: (next) => props.onExpandedChange?.(next),
  });
  const [contentRef, height] = createContentHeight();
  const label = children(() => (expanded() ? props.hideLabel : props.showLabel));
  const isTaller = () => height() > props.maxHeight;
  const hasControl = () => isTaller() && rendersSomething(label());
  const shownHeight = () => {
    if (!expanded()) return `${props.maxHeight}px`;
    return height() === 0 ? undefined : `${height()}px`;
  };
  const panelDuration = createPanelDuration();
  const { root, part } = createBehaviour(collapsible, () => ({
    open: expanded(),
    onOpenChange: setExpanded,
  })).bind(
    createParts(spoilerVariables, styles, props, {
      keep: [
        "id",
        "maxHeight",
        "showLabel",
        "hideLabel",
        "controlRef",
        "defaultExpanded",
        "expanded",
        "onExpandedChange",
        "transitionDuration",
        "showAriaLabel",
        "hideAriaLabel",
        "children",
      ],
      drawnByComponents: ["control"],
      variables: {
        "spoiler-transition-duration": (given) => panelDuration(given.transitionDuration),
      },
      own: {
        get id() {
          return id();
        },
      },
      mod: () => ({ "has-spoiler": hasControl() }),
      attributesOf: {
        content: () => ({ "data-cut": !expanded() && isTaller() ? "" : undefined }),
        control: () => ({
          "aria-controls": contentId(),
          "aria-label": expanded() ? props.hideAriaLabel : props.showAriaLabel,
        }),
      },
    }),
    {
      control: {
        slot: "trigger",
        ours: ["aria-controls"],
        own: { ref: (element: HTMLButtonElement) => giveRef(props.controlRef, element) },
      },
    },
  );
  return (
    <div {...root}>
      <SpoilerColumn unstyled={props.unstyled}>
        <Show when={hasControl()}>
          <Link component="button" {...part("control")} unstyled={props.unstyled}>
            {label()}
          </Link>
        </Show>
        <div
          {...part("content", () => ({ style: { "max-height": shownHeight() } }))}
          id={contentId()}
        >
          <div ref={contentRef}>{props.children}</div>
        </div>
      </SpoilerColumn>
    </div>
  );
}

Spoiler.classes = {
  root: stableClass("Spoiler", "root"),
  content: stableClass("Spoiler", "content"),
  control: stableClass("Spoiler", "control"),
};
Spoiler.varsResolver = varsResolverOf(spoilerVariables, defaults, rootVariables);
Spoiler.extend = extend<SpoilerProps>;
Spoiler.withProps = withProps(Spoiler);
