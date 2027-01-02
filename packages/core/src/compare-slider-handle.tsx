import * as stylex from "@stylexjs/stylex";
import type { ComponentProps, JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { type CompareOrientation, spokenPosition } from "#/src/compare-slider-values.ts";
import { compiledClass } from "#/src/part-sources.ts";
import { givenUnder } from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";

const withinTheHandle = stylex.create({ box: { display: "contents" } });

type Name = "aria-describedby" | "aria-label" | "aria-labelledby" | "aria-valuetext";

type HandleProps = {
  readonly [name in Name | "tabindex"]: ComponentProps<"div">[name];
} & {
  readonly children: JSX.Element;
  readonly disabled: boolean | undefined;
  readonly isDragged: boolean;
  readonly isHidden: boolean;
  readonly keyboardStep: number;
  readonly onElement: (element: HTMLDivElement) => void;
  readonly orientation: CompareOrientation;
  readonly part: (name: "handle") => object;
  readonly position: number;
  readonly unstyled: boolean | undefined;
};

const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function CompareSliderHandle(props: HandleProps): JSX.Element {
  const own = props.part("handle");
  const custom = children(() => props.children);
  const isCustom = () => rendersSomething(custom());
  const named = (name: Name) => props[name] ?? (givenUnder(own, name) as string | undefined);
  const givenTabindex = () =>
    props.tabindex ?? (givenUnder(own, "tabindex") as number | undefined) ?? 0;
  return (
    <div
      {...own}
      role="slider"
      ref={props.onElement}
      tabindex={props.disabled ? -1 : givenTabindex()}
      aria-label={named("aria-label")}
      aria-labelledby={named("aria-labelledby")}
      aria-describedby={named("aria-describedby")}
      aria-valuetext={named("aria-valuetext") ?? spokenPosition(props.position, props.keyboardStep)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={props.position}
      aria-orientation={props.orientation}
      aria-disabled={
        props.disabled ? "true" : (givenUnder(own, "aria-disabled") as "true" | "false" | undefined)
      }
      data-custom={flag(isCustom())}
      data-disabled={flag(props.disabled)}
      data-dragging={flag(props.isDragged)}
      data-hidden={flag(props.isHidden)}
      data-orientation={props.orientation}
    >
      <Show when={isCustom()} fallback={<Grip isVertical={props.orientation === "vertical"} />}>
        <div
          class={props.unstyled ? undefined : compiledClass(withinTheHandle.box)}
          inert={props.disabled === true || props.isHidden}
        >
          {custom()}
        </div>
      </Show>
    </div>
  );
}

function Grip(props: { readonly isVertical: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      width="50%"
      height="50%"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
    >
      <path
        d={
          props.isVertical
            ? "M4.5 6 8 2.5 11.5 6M4.5 10 8 13.5 11.5 10"
            : "M6 4.5 2.5 8 6 11.5M10 4.5 13.5 8 10 11.5"
        }
      />
    </svg>
  );
}
