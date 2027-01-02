import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { CloseButton, type CloseButtonProps } from "#/src/CloseButton.tsx";
import { isUnstyled } from "#/src/part-sources.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { useTour } from "#/src/tour-context.ts";

const nativeControl = ":is(:enabled, :disabled)";

const styles = stylex.create({
  root: {
    insetInlineEnd: tokens["--osechi-spacing-xs"],
    position: { default: null, [nativeControl]: "absolute" },
    top: tokens["--osechi-spacing-xs"],
  },
});

export type TourCloseButtonProps = ElementProps<
  "button",
  typeof styles,
  {
    size?: CloseButtonProps["size"];
    variant?: CloseButtonProps["variant"];
    radius?: CloseButtonProps["radius"];
    iconSize?: CloseButtonProps["iconSize"];
    icon?: CloseButtonProps["icon"];
    disabled?: CloseButtonProps["disabled"];
    children?: CloseButtonProps["children"];
  }
>;

const defaults = defaultsOf<TourCloseButtonProps>("TourCloseButton")({ variant: "transparent" });

export function TourCloseButton(rawProps: TourCloseButtonProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.CloseButton");
  const carried = tour.carried({ root: "closeButton" });
  const content = children(() => props.children);
  const isNamedByItsText = () =>
    rendersSomething(content()) && ["string", "number"].includes(typeof content());
  const { root } = createParts("TourCloseButton", styles, props, {
    keep: ["children", "size", "variant"],
    own: {
      get "aria-label"() {
        return isNamedByItsText() ? undefined : tour.labels().close;
      },
    },
    carried,
    wraps: [],
  });
  return (
    <Show when={tour.withCloseButton()}>
      <CloseButton
        {...root}
        size={props.size}
        variant={props.variant}
        unstyled={isUnstyled(props, carried)}
        onClick={(event) => {
          tour.close();
          callHandler(props.onClick, event);
        }}
      >
        {content()}
      </CloseButton>
    </Show>
  );
}

TourCloseButton.classes = { root: stableClass("TourCloseButton", "root") };
TourCloseButton.extend = extend<TourCloseButtonProps>;
TourCloseButton.withProps = withProps(TourCloseButton);
