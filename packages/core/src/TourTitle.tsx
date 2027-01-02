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
    fontSize: tokens["--osechi-font-size-md"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    lineHeight: 1.5,
    margin: 0,
    marginBottom: tokens["--osechi-spacing-xs"],
    overflowWrap: "anywhere",
    paddingInlineEnd: "2rem",
  },
});

export type TourTitleProps = ElementProps<"h3", typeof styles>;

const defaults = defaultsOf<TourTitleProps>("TourTitle")({});

export function TourTitle(rawProps: TourTitleProps) {
  const props = withDefaults(defaults, rawProps);
  const tour = useTour("Tour.Title");
  const id = tour.title.add(() => props.id);
  const { root } = createParts("TourTitle", styles, props, {
    keep: ["children"],
    own: {
      get id() {
        return id();
      },
    },
    carried: tour.carried({ root: "title" }),
  });
  return <h3 {...root}>{props.children}</h3>;
}

TourTitle.classes = { root: stableClass("TourTitle", "root") };
TourTitle.extend = extend<TourTitleProps>;
TourTitle.withProps = withProps(TourTitle);
