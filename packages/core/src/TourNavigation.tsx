import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Button } from "#/src/Button.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isUnstyled } from "#/src/part-sources.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { useTour } from "#/src/tour-context.ts";
import { stepAfter, stepBefore } from "#/src/tour-states.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    flexWrap: "wrap",
    gap: tokens["--osechi-spacing-xs"],
    marginTop: tokens["--osechi-spacing-md"],
  },
  navigationButton: {
    "::after": {
      content: { default: null, "@media (pointer: coarse)": '""' },
      insetBlock: "-0.25rem",
      insetInline: 0,
      position: "absolute",
    },
  },
  stepCounter: {
    color: tokens["--osechi-color-muted"],
    flexGrow: 1,
    fontSize: tokens["--osechi-font-size-sm"],
    fontVariantNumeric: "tabular-nums",
    textAlign: "center",
  },
});

export type TourNavigationProps = ElementProps<"div", typeof styles, { children?: never }>;

const defaults = defaultsOf<TourNavigationProps>("TourNavigation")({});

export function TourNavigation(rawProps: TourNavigationProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Navigation");
  const carried = tour.carried({
    root: "navigation",
    navigationButton: "navigationButton",
    stepCounter: "stepCounter",
  });
  const { root, part } = createParts("TourNavigation", styles, props, {
    drawnByComponents: ["navigationButton"],
    carried,
  });
  const after = () => stepAfter(tour.step(), tour.stepsCount());
  const unstyled = () => isUnstyled(props, carried);
  return (
    <div {...root}>
      <Button
        variant="default"
        size="compact-sm"
        unstyled={unstyled()}
        {...part("navigationButton")}
        onClick={() => tour.close()}
      >
        {tour.labels().skip}
      </Button>
      <span aria-live="polite" {...part("stepCounter")}>
        {tour.labels().stepCounter(tour.step() + 1, tour.stepsCount())}
      </span>
      <Show when={tour.step() !== 0}>
        <Button
          variant="default"
          size="compact-sm"
          unstyled={unstyled()}
          {...part("navigationButton")}
          onClick={() => tour.setStep(stepBefore(tour.step()))}
        >
          {tour.labels().back}
        </Button>
      </Show>
      <Button
        color={tour.color()}
        size="compact-sm"
        unstyled={unstyled()}
        {...part("navigationButton")}
        onClick={() => {
          const next = after();
          if (next === "close") tour.close();
          else tour.setStep(next);
        }}
      >
        {after() === "close" ? tour.labels().close : tour.labels().next}
      </Button>
    </div>
  );
}

TourNavigation.classes = {
  root: stableClass("TourNavigation", "root"),
  navigationButton: stableClass("TourNavigation", "navigationButton"),
  stepCounter: stableClass("TourNavigation", "stepCounter"),
};
TourNavigation.extend = extend<TourNavigationProps>;
TourNavigation.withProps = withProps(TourNavigation);
