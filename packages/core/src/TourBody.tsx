import * as stylex from "@stylexjs/stylex";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { useTour } from "#/src/tour-context.ts";

const styles = stylex.create({
  root: {
    color: tokens["--osechi-color-muted"],
    fontSize: tokens["--osechi-font-size-sm"],
    lineHeight: "calc(10 / 7)",
    overflowWrap: "anywhere",
  },
});

export type TourBodyProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<TourBodyProps>("TourBody")({});

export function TourBody(rawProps: TourBodyProps) {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Body");
  const id = tour.body.add(() => props.id);
  const { root } = createParts("TourBody", styles, props, {
    keep: ["children"],
    own: {
      get id() {
        return id();
      },
    },
    carried: tour.carried({ root: "body" }),
  });
  return <div {...root}>{props.children}</div>;
}

TourBody.classes = { root: stableClass("TourBody", "root") };
TourBody.extend = extend<TourBodyProps>;
TourBody.withProps = withProps(TourBody);
