import { Dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { Show } from "solid-js";

type ModalScrollAreaProps = {
  readonly component: ValidComponent | undefined;
  readonly maxHeight: string;
  readonly children: JSX.Element;
};

export function ModalScrollArea(props: ModalScrollAreaProps): JSX.Element {
  return (
    <Show when={props.component} fallback={props.children}>
      {(component) => (
        <Dynamic component={component()} style={{ "max-height": props.maxHeight }}>
          {props.children}
        </Dynamic>
      )}
    </Show>
  );
}
