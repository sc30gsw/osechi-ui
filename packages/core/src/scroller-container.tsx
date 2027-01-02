import type { ComponentProps, JSX } from "@solidjs/web";
import { scrollIntoTheClear } from "#/src/scroller-clear-area.ts";

type ContainerProps = {
  readonly children: JSX.Element;
  readonly control: () => HTMLElement | undefined;
  readonly draggable: boolean | undefined;
  readonly part: (name: "container" | "content") => object;
  readonly scroller: {
    readonly dragHandlers: Pick<ComponentProps<"div">, "onMouseDown">;
    readonly isDragging: () => boolean;
    readonly ref: (element: HTMLDivElement) => void;
  };
};

const flag = (given: boolean | undefined) => (given ? "" : undefined);

export function ScrollerContainer(props: ContainerProps): JSX.Element {
  const uncover = (event: FocusEvent & { currentTarget: HTMLDivElement }) => {
    const { currentTarget: container, target } = event;
    if (target === container || !(target instanceof Element)) return;
    if (target.matches(":focus-visible")) scrollIntoTheClear(container, target, props.control());
  };
  return (
    <div
      role="presentation"
      {...props.part("container")}
      data-draggable={flag(props.draggable)}
      data-dragging={flag(props.scroller.isDragging())}
      ref={props.scroller.ref}
      onFocusIn={uncover}
      {...props.scroller.dragHandlers}
    >
      <div {...props.part("content")}>{props.children}</div>
    </div>
  );
}
