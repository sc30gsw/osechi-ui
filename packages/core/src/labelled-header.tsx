import type { ComponentProps, JSX } from "@solidjs/web";
import { children, type Component, Show } from "solid-js";
import type { ModalCloseButton } from "#/src/ModalCloseButton.tsx";
import { rendersSomething } from "#/src/renders-something.ts";

type LabelledHeaderProps = {
  readonly header: Component<{ children?: JSX.Element }>;
  readonly title: Component<{ children?: JSX.Element }>;
  readonly closeButton: Component<ComponentProps<typeof ModalCloseButton>>;
  readonly label: JSX.Element;
  readonly withCloseButton: boolean;
  readonly closeButtonProps: ComponentProps<typeof ModalCloseButton> | undefined;
};

export function LabelledHeader(props: LabelledHeaderProps): JSX.Element {
  const label = children(() => props.label);
  const labelled = () => rendersSomething(label());
  return (
    <Show when={labelled() || props.withCloseButton}>
      <props.header>
        <Show when={labelled()}>
          <props.title>{label()}</props.title>
        </Show>
        <Show when={props.withCloseButton}>
          <props.closeButton {...props.closeButtonProps} />
        </Show>
      </props.header>
    </Show>
  );
}
