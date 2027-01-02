import { ScrollArea, type ScrollAreaProps } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";

type GridScrollerProps = {
  readonly inScrollArea: boolean | undefined;
  readonly limitsHeight: boolean;
  readonly scrollAreaProps: ScrollAreaProps | undefined;
  readonly unstyled: boolean | undefined;
  readonly viewportRef: (element: HTMLDivElement) => void;
  readonly children: JSX.Element;
};

export function GridScroller(props: GridScrollerProps): JSX.Element {
  const content = children(() => props.children);
  return (
    <Show when={props.inScrollArea} fallback={content()}>
      <ScrollArea
        unstyled={props.unstyled}
        offsetScrollbars="present"
        scrollbars={props.limitsHeight ? "xy" : "x"}
        {...props.scrollAreaProps}
        viewportRef={(element) => {
          props.viewportRef(element);
          props.scrollAreaProps?.viewportRef?.(element);
        }}
      >
        {content()}
      </ScrollArea>
    </Show>
  );
}
