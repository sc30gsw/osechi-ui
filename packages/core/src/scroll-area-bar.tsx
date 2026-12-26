import { omit, onSettled } from "solid-js";
import type { Behaviour, scrollArea } from "#/src/headless.ts";
import type { Look } from "#/src/joined-look.ts";
import type { GivenToPart } from "#/src/parts.ts";
import type { ScrollAreaOwnProps } from "#/src/scroll-area-props.ts";
import { goToThePress, wheelAlong } from "#/src/scroll-area-bar-input.ts";

type ScrollAreaBarProps = {
  readonly orientation: "horizontal" | "vertical";
  readonly behaviour: Behaviour<typeof scrollArea>;
  readonly part: (name: "scrollbar" | "thumb", given: GivenToPart) => Look;
  readonly unstyled: boolean | undefined;
  readonly position: ScrollAreaOwnProps["verticalScrollbarPosition"];
  readonly hidden: "" | undefined;
  readonly onHover: (hovered: boolean) => void;
};

export function ScrollAreaBar(props: ScrollAreaBarProps) {
  const alongTheBar = () => ({ id: props.orientation, orientation: props.orientation });
  const bound = props.behaviour.bind(
    {
      root: {},
      part: (name: "scrollbar" | "thumb") =>
        props.part(name, () => ({ "data-orientation": props.orientation })),
    },
    {
      scrollbar: {
        slot: "scrollbar",
        props: alongTheBar,
        own: {
          ref: (scrollbar: HTMLElement) => {
            scrollbar.addEventListener("pointerdown", goToThePress);
            scrollbar.addEventListener("wheel", wheelAlong(props.orientation), { passive: true });
          },
          onMouseEnter: () => props.onHover(true),
          onMouseLeave: () => props.onHover(false),
        },
        sdkStyle: (written) =>
          props.unstyled ? written : omit(written, "inset-inline-start", "inset-inline-end"),
      },
      thumb: { slot: "thumb", props: alongTheBar },
    },
  );
  const thumb = bound.part("thumb");
  onSettled(() => () => props.onHover(false));
  return (
    <div
      {...bound.part("scrollbar")}
      data-vertical-scrollbar-position={props.position}
      data-hidden={props.hidden}
    >
      <div {...thumb} />
    </div>
  );
}
