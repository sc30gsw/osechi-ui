import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import type { RootGiven } from "#/src/part-props.ts";
import { ScrollArea, type ScrollAreaProps } from "#/src/ScrollArea.tsx";

type TableScrollerProps = {
  readonly native: boolean;
  readonly limitsHeight: boolean;
  readonly scrollAreaProps: ScrollAreaProps | undefined;
  readonly unstyled: boolean | undefined;
  readonly root: RootGiven;
  readonly children: JSX.Element;
};

export function TableScroller(props: TableScrollerProps): JSX.Element {
  const content = children(() => props.children);
  return (
    <Show
      when={props.native}
      fallback={
        <ScrollArea
          unstyled={props.unstyled}
          offsetScrollbars={props.limitsHeight ? true : "x"}
          {...props.scrollAreaProps}
          {...props.root}
          class={[props.scrollAreaProps?.class, props.root.class]}
          style={[props.scrollAreaProps?.style, props.root.style]}
        >
          {content()}
        </ScrollArea>
      }
    >
      <div {...props.root}>{content()}</div>
    </Show>
  );
}
