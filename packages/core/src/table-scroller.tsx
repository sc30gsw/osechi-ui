import type { JSX } from "@solidjs/web";
import { children, omit, Show } from "solid-js";
import { isRecord } from "#/src/box-mod.ts";
import { handingOnStyleProps } from "#/src/carried-styling.ts";
import { underRoot } from "#/src/part-attributes.ts";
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
  const givenRoot = (): Readonly<Record<string, unknown>> | undefined => {
    const attributes = props.root.attributes;
    return isRecord(attributes) && isRecord(attributes.root) ? attributes.root : undefined;
  };
  return (
    <Show
      when={props.native}
      fallback={
        <ScrollArea
          unstyled={props.unstyled}
          offsetScrollbars={props.limitsHeight ? true : "x"}
          {...props.scrollAreaProps}
          {...props.root}
          {...handingOnStyleProps(() => props.styleProps)}
          attributes={underRoot(props.scrollAreaProps?.attributes, givenRoot())}
          class={[props.scrollAreaProps?.class, props.root.class]}
          style={[props.scrollAreaProps?.style, props.root.style]}
        >
          {content()}
        </ScrollArea>
      }
    >
      <div {...omit(props.root, "attributes")} {...givenRoot()}>
        {content()}
      </div>
    </Show>
  );
}
