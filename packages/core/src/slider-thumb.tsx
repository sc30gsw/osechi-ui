import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createSignal, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { sliderForAgent } from "#/src/slider-for-agent.ts";
import { flag, type SliderControl } from "#/src/slider-control.ts";
import type { SliderRootProps } from "#/src/slider-props.ts";
import { percentOf } from "#/src/slider-values.ts";
import { textId } from "#/src/text-id.ts";
import { type TransitionProps, TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

export type SliderThumbProps = Omit<
  ComponentProps<"div">,
  "children" | "innerHTML" | "innerText" | "role" | "tabindex" | "textContent"
> & {
  readonly [data: `data-${string}`]: string | number | boolean | undefined;
};

export type SliderLabelTransition = Partial<Omit<TransitionProps, "children" | "mounted">>;

type ThumbProps = {
  readonly slider: SliderRootProps;
  readonly control: SliderControl;
  readonly nearestTo: (asked: number) => number | undefined;
  readonly onAsked: (to: number) => void;
  readonly field: SliderField;
  readonly value: number;
  readonly id: SliderThumbProps["id"];
  readonly name: string | undefined;
  readonly given: SliderThumbProps | undefined;
  readonly children: JSX.Element;
  readonly onElement: (element: HTMLDivElement) => void;
  readonly part: (name: "thumb" | "label", given: GivenToPart) => object;
};

type SliderField = {
  readonly id: () => SliderThumbProps["id"];
  readonly labelledBy: () => string | undefined;
  readonly describedBy: () => string | undefined;
};

export function createSliderField(given: () => SliderThumbProps | undefined): SliderField {
  const field = useInputWrapper()?.claim({
    id: () => textId(given()?.id),
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  const held = () => (field?.held() ? field : undefined);
  return {
    id: () => held()?.id() ?? given()?.id,
    labelledBy: () => held()?.labelledBy(),
    describedBy: () => held()?.describedBy(),
  };
}

export function SliderThumb(props: ThumbProps): JSX.Element {
  const [focused, setFocused] = createSignal(false);
  const tellAgent = sliderForAgent({
    value: () => props.value,
    reached: () => props.control.ruler().reached,
    isOff: () => props.slider.disabled === true,
    nearestTo: (asked) => (props.control.isOff() ? undefined : props.nearestTo(asked)),
    move: (to) => props.onAsked(to),
  });
  const scale = (value: number) => props.slider.scale?.(value) ?? value;
  const scaled = () => scale(props.value);
  const names = (): ComponentProps<"div"> => {
    if (props.name) return { "aria-label": props.name, "aria-labelledby": undefined };
    const named = [props.slider, { "aria-labelledby": props.field.labelledBy() }, props.given].find(
      (given) => given?.["aria-label"] !== undefined || given?.["aria-labelledby"] !== undefined,
    );
    return { "aria-label": named?.["aria-label"], "aria-labelledby": named?.["aria-labelledby"] };
  };
  const valueText = () => {
    const given = props.slider.thumbValueText;
    return typeof given === "function" ? given(scaled()) : given;
  };
  const shownLabel = () => {
    const given = props.slider.label;
    if (given === undefined) return scaled();
    return typeof given === "function" ? given(scaled()) : given;
  };
  const isLabelShown = () =>
    props.slider.labelAlwaysOn === true ||
    props.control.active() ||
    (props.slider.showLabelOnHover && props.control.hovered()) ||
    focused();
  const own = props.part("thumb", () => ({
    class: props.given?.class,
    style: [
      props.given?.style,
      { "--slider-thumb-offset": `${percentOf(props.value, props.control.ruler())}%` },
    ],
  }));
  return (
    <div
      {...props.given}
      {...own}
      {...props.control.flags}
      {...names()}
      id={props.id}
      tabindex={props.slider.disabled ? -1 : 0}
      aria-describedby={
        props.slider["aria-describedby"] ??
        props.field.describedBy() ??
        props.given?.["aria-describedby"]
      }
      aria-disabled={props.slider.disabled ? "true" : undefined}
      aria-orientation={props.slider.orientation}
      aria-valuemax={scale(props.control.ruler().shown.to)}
      aria-valuemin={scale(props.control.ruler().shown.from)}
      aria-valuenow={scaled()}
      aria-valuetext={valueText() ?? props.given?.["aria-valuetext"]}
      data-dragging={flag(props.control.active())}
      role="slider"
      ref={[props.onElement, tellAgent ?? []]}
      onFocus={(event) => {
        setFocused(true);
        callHandler(props.given?.onFocus, event);
      }}
      onBlur={(event) => {
        setFocused(false);
        callHandler(props.given?.onBlur, event);
      }}
      onKeyDown={(event) => {
        callHandler(props.given?.onKeyDown, event);
        if (event.cancelBubble) props.control.handleKey(event);
      }}
      onClick={(event) => {
        callHandler(props.given?.onClick, event);
        event.stopPropagation();
      }}
    >
      {props.children}
      <TransitionWithoutThemeDefaults
        transition="fade"
        duration={0}
        {...props.slider.labelTransitionProps}
        mounted={isLabelShown()}
      >
        {(style) => {
          const label = children(shownLabel);
          const own = props.part("label", () => ({ style: style() }));
          return (
            <Show when={rendersSomething(label())}>
              <div {...own} data-orientation={props.slider.orientation}>
                {label()}
              </div>
            </Show>
          );
        }}
      </TransitionWithoutThemeDefaults>
    </div>
  );
}
