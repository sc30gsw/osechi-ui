import type { ComponentProps, JSX } from "@solidjs/web";
import { children, omit, Show } from "solid-js";
import { AccordionChevron } from "#/src/AccordionChevron.tsx";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { GivenToPart } from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";

export type ScrollerControlProps = Omit<
  ComponentProps<"button">,
  "children" | "innerHTML" | "innerText" | "textContent"
> & {
  readonly [data: `data-${string}`]: string | number | boolean | undefined;
};

type ControlProps = {
  readonly given: ScrollerControlProps | undefined;
  readonly icon: JSX.Element;
  readonly label: string;
  readonly onElement: (element: HTMLButtonElement) => void;
  readonly part: (name: "control" | "chevron", given?: GivenToPart) => object;
  readonly position: "start" | "end";
  readonly scroll: () => void;
  readonly shown: boolean;
  readonly unstyled: boolean | undefined;
};

export function ScrollerControl(props: ControlProps): JSX.Element {
  const icon = children(() => props.icon);
  const own = props.part("control", () => ({
    class: props.given?.class,
    style: props.given?.style,
  }));
  return (
    <button
      {...buttonAttributes({ component: "button" }, props.given?.type)}
      aria-label={props.given?.["aria-label"] ?? props.label}
      aria-hidden={props.given?.["aria-hidden"] ?? (props.shown ? undefined : "true")}
      tabindex={props.given?.tabindex ?? (props.shown ? 0 : -1)}
      {...omit(
        props.given ?? {},
        "aria-hidden",
        "aria-label",
        "class",
        "onClick",
        "ref",
        "style",
        "tabindex",
        "type",
      )}
      {...own}
      data-position={props.position}
      data-hidden={props.shown ? undefined : ""}
      ref={[props.given?.ref ?? [], props.onElement]}
      onClick={(event) => {
        callHandler(props.given?.onClick, event);
        if (!event.defaultPrevented) props.scroll();
      }}
    >
      <Show
        when={rendersSomething(icon())}
        fallback={<AccordionChevron {...props.part("chevron")} unstyled={props.unstyled} />}
      >
        {icon()}
      </Show>
    </button>
  );
}
