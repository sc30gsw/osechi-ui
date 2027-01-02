import type { JSX } from "@solidjs/web";
import type { CompareOrientation } from "#/src/compare-slider-values.ts";
import { booleanAttribute } from "#/src/css-syntax.ts";
import { givenUnder } from "#/src/parts.ts";

type LayerProps = {
  readonly children: JSX.Element;
  readonly disabled: boolean | undefined;
  readonly isCovered: boolean;
  readonly name: "after" | "before";
  readonly orientation: CompareOrientation;
  readonly part: (name: "after" | "before") => object;
};

export function CompareSliderLayer(props: LayerProps): JSX.Element {
  const own = props.part(props.name);
  return (
    <div
      {...own}
      data-disabled={props.disabled ? "" : undefined}
      data-orientation={props.orientation}
      inert={
        props.disabled ||
        props.isCovered ||
        booleanAttribute(givenUnder(own, "inert") as boolean | "" | undefined)
      }
    >
      {props.children}
    </div>
  );
}
