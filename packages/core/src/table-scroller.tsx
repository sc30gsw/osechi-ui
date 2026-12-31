import type { JSX } from "@solidjs/web";
import { children, omit, Show } from "solid-js";
import { handingOnStyleProps, wrappedThemeOf } from "#/src/carried-styling.ts";
import type { RootGiven } from "#/src/part-props.ts";
import { ScrollArea, type ScrollAreaProps } from "#/src/ScrollArea.tsx";
import type { StyleProps } from "#/src/style-props.ts";

type TableScrollerProps = {
  readonly native: boolean;
  readonly limitsHeight: boolean;
  readonly scrollAreaProps: ScrollAreaProps | undefined;
  readonly unstyled: boolean | undefined;
  readonly root: RootGiven;
  readonly styleProps: StyleProps;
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
          {...handingOnStyleProps(
            () => props.styleProps,
            () => props.root,
          )}
          class={[props.scrollAreaProps?.class, props.root.class]}
          style={[props.scrollAreaProps?.style, props.root.style]}
        >
          {content()}
        </ScrollArea>
      }
    >
      <div {...wrappedThemeOf(props.root)?.rootAttributes} {...omit(props.root, "wrappedTheme")}>
        {content()}
      </div>
    </Show>
  );
}
