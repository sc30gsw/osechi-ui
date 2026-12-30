import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { Show } from "solid-js";

type ModalScrollAreaProps = {
  readonly component: ValidComponent | undefined;
  readonly sizing: JSX.CSSProperties;
  readonly children: JSX.Element;
};

export function ModalScrollArea(props: ModalScrollAreaProps): JSX.Element {
  const Area = dynamic(() => props.component);
  return (
    <Show when={props.component} fallback={props.children}>
      <Area style={props.sizing}>{props.children}</Area>
    </Show>
  );
}
