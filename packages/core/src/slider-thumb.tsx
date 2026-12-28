import type { ComponentProps, JSX } from "@solidjs/web";
import { createSignal, Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { type TransitionProps, TransitionWithoutThemeDefaults } from "#/src/transition.tsx";

export type SliderThumbProps = Omit<ComponentProps<"div">, "children" | "role" | "tabindex"> & {
  readonly [data: `data-${string}`]: string | number | boolean | undefined;
};

export type SliderLabelTransition = Partial<Omit<TransitionProps, "children" | "mounted">>;

type ThumbProps = {
  readonly attributes: ComponentProps<"div">;
  readonly given: SliderThumbProps | undefined;
  readonly children: JSX.Element;
  readonly label: JSX.Element;
  readonly labelPart: (style: () => JSX.CSSProperties) => object;
  readonly labelShown: boolean;
  readonly labelTransition: SliderLabelTransition | undefined;
  readonly orientation: "horizontal" | "vertical";
  readonly onElement: (element: HTMLDivElement) => void;
  readonly onKey: (event: KeyboardEvent) => void;
};

export function SliderThumb(props: ThumbProps): JSX.Element {
  const [focused, setFocused] = createSignal(false);
  return (
    <div
      {...props.given}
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
          const own = props.labelPart(style);
          return (
            <Show when={rendersSomething(props.label)}>
              <div {...own} data-orientation={props.orientation}>
                {props.label}
              </div>
            </Show>
          );
        }}
      </TransitionWithoutThemeDefaults>
    </div>
  );
}
