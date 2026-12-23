import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { Show } from "solid-js";

type ModalScrollAreaProps = {
  readonly component: ValidComponent | undefined;
  readonly maxHeight: string;
  readonly children: JSX.Element;
};

export function ModalScrollArea(props: ModalScrollAreaProps): JSX.Element {
  const ScrollArea = dynamic(() => props.component ?? "div");
  return (
    <Show when={props.component !== undefined} fallback={props.children}>
      <ScrollArea style={{ "max-height": props.maxHeight }}>{props.children}</ScrollArea>
    </Show>
  );
}
