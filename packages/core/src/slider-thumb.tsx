import type { ComponentProps, JSX } from "@solidjs/web";
import { children, createSignal, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { type TransitionProps, TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

export type SliderThumbProps = Omit<
  ComponentProps<"div">,
  "children" | "innerHTML" | "innerText" | "role" | "tabindex" | "textContent"
> & {
  readonly [data: `data-${string}`]: string | number | boolean | undefined;
};

export type SliderLabelTransition = Partial<Omit<TransitionProps, "children" | "mounted">>;

type ThumbProps = {
  readonly attributes: ComponentProps<"div">;
  readonly given: SliderThumbProps | undefined;
  readonly children: JSX.Element;
  readonly label: JSX.Element;
  readonly labelShown: boolean;
  readonly labelTransition: SliderLabelTransition | undefined;
  readonly orientation: "horizontal" | "vertical";
  readonly onElement: (element: HTMLDivElement) => void;
  readonly offset: number;
  readonly onKey: (event: KeyboardEvent) => void;
  readonly part: (name: "thumb" | "label", given: GivenToPart) => object;
};

export function SliderThumb(props: ThumbProps): JSX.Element {
  const [focused, setFocused] = createSignal(false);
  const own = props.part("thumb", () => ({
    class: props.given?.class,
    style: [props.given?.style, { "--slider-thumb-offset": `${props.offset}%` }],
  }));
  return (
    <div
      {...props.given}
      {...own}
      {...props.attributes}
      role="slider"
      ref={[props.given?.ref ?? [], props.onElement]}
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
        if (event.cancelBubble) props.onKey(event);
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
        {...props.labelTransition}
        mounted={props.labelShown || focused()}
      >
        {(style) => {
          const label = children(() => props.label);
          const own = props.part("label", () => ({ style: style() }));
          return (
            <Show when={rendersSomething(label())}>
              <div {...own} data-orientation={props.orientation}>
                {label()}
              </div>
            </Show>
          );
        }}
      </TransitionWithoutThemeDefaults>
    </div>
  );
}
