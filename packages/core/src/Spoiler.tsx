import { createElementSize } from "@osechi/primitives";
import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createSignal, createUniqueId, onSettled, Show } from "solid-js";
import { giveRef } from "#/src/give-ref.ts";
import { collapsible, createBehaviour } from "#/src/headless.ts";
import { Link } from "#/src/Link.tsx";
import { createPanelDuration } from "#/src/panel-duration.ts";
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
import { spoilerVariables } from "#/src/Spoiler.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { textId } from "#/src/text-id.ts";

const styles = stylex.create({
  root: {
    display: "flex",
    flexDirection: "column",
    position: "relative",
  },
  content: {
    display: "flex",
    flexDirection: "column",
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
    minHeight: { default: "1.5rem", "@media (pointer: coarse)": "2.5rem" },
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
    /** What the control says while the content is expanded. With `null`, expanded content shows no control. A theme's `defaultProps` and `withProps` take it only as text or `false`. */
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
  const size = createElementSize<HTMLDivElement>();
  let measured: HTMLDivElement | undefined;
  const [height, setHeight] = createSignal(() => size.height());
  onSettled(() => {
    if (measured !== undefined) setHeight(measured.offsetHeight);
  });
  const label = children(() => (expanded() ? props.hideLabel : props.showLabel));
  const hasControl = () => height() > props.maxHeight && rendersSomething(label());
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
  const content = part("content", () => ({ style: { "max-height": shownHeight() } }));
  return (
    <div {...root}>
      <Show when={hasControl()}>
        <Link component="button" {...part("control")} unstyled={props.unstyled}>
          {label()}
        </Link>
      </Show>
      <div {...content} id={contentId()}>
        <div ref={[size.ref, (element) => (measured = element)]}>{props.children}</div>
      </div>
    </div>
  );
}

Spoiler.classes = {
  root: stableClass("Spoiler", "root"),
  content: stableClass("Spoiler", "content"),
  control: stableClass("Spoiler", "control"),
};
Spoiler.extend = extend<SpoilerProps>;
Spoiler.withProps = withProps(Spoiler);
