import {
  Button,
  Tour,
  type TourBodyProps,
  type TourCloseButtonProps,
  type TourNavigationProps,
  type TourOverlayProps,
  type TourRootProps,
  type TourTargetRect,
  type TourTitleProps,
  type TourTooltipProps,
} from "@osechi/core";
import { createSignal } from "solid-js";
import { inTheMiddle, opener } from "#/tour-plays.ts";

type TourSceneProps = {
  readonly keepsItsRoot?: boolean;
  readonly isInTheMiddle?: boolean;
  readonly root?: Partial<TourRootProps>;
  readonly overlay?: TourOverlayProps;
  readonly tooltip?: TourTooltipProps;
  readonly closeButton?: TourCloseButtonProps;
  readonly title?: TourTitleProps;
  readonly body?: TourBodyProps;
  readonly navigation?: TourNavigationProps;
};

export function TourScene(props: TourSceneProps) {
  const [active, setActive] = createSignal(() => props.root?.active ?? false);
  const [save, setSave] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const [hole, setHole] = createSignal<TourTargetRect>();
  return (
    <div
      style={
        props.isInTheMiddle === true
          ? inTheMiddle
          : { display: "flex", gap: "1rem", padding: "2rem" }
      }
    >
      <Button
        onClick={() => {
          const box = save()?.getBoundingClientRect();
          if (box !== undefined) {
            const { top, left, width, height } = box;
            setHole({ top, left, width, height });
          }
          setActive(true);
        }}
      >
        {opener}
      </Button>
      <Button ref={setSave}>Save</Button>
      <Tour.Root
        stepsCount={3}
        {...props.root}
        active={active() || props.keepsItsRoot === true}
        onClose={() => {
          props.root?.onClose?.();
          setActive(false);
        }}
      >
        <Tour.Overlay targetRect={hole()} {...props.overlay} />
        <Tour.Tooltip
          targetElement={save()}
          {...props.tooltip}
          mounted={props.keepsItsRoot === true ? active() : (props.tooltip?.mounted ?? true)}
        >
          <Tour.CloseButton {...props.closeButton} />
          <Tour.Title {...props.title}>{props.title?.children ?? "Save"}</Tour.Title>
          <Tour.Body {...props.body}>{props.body?.children ?? "Keep your page here."}</Tour.Body>
          <Tour.Navigation {...props.navigation} />
        </Tour.Tooltip>
      </Tour.Root>
    </div>
  );
}
