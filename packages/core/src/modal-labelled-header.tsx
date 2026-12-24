import type { JSX } from "@solidjs/web";
import { children, Show } from "solid-js";
import { ModalCloseButton, type ModalCloseButtonProps } from "#/src/ModalCloseButton.tsx";
import { ModalHeader } from "#/src/ModalHeader.tsx";
import { ModalTitle } from "#/src/ModalTitle.tsx";
import { rendersSomething } from "#/src/renders-something.ts";

type ModalLabelledHeaderProps = {
  readonly label: JSX.Element;
  readonly withCloseButton: boolean;
  readonly closeButtonProps: ModalCloseButtonProps | undefined;
};

export function ModalLabelledHeader(props: ModalLabelledHeaderProps): JSX.Element {
  const label = children(() => props.label);
  const labelled = () => rendersSomething(label());
  return (
    <Show when={labelled() || props.withCloseButton}>
      <ModalHeader>
        <Show when={labelled()}>
          <ModalTitle>{label()}</ModalTitle>
        </Show>
        <Show when={props.withCloseButton}>
          <ModalCloseButton {...props.closeButtonProps} />
        </Show>
      </ModalHeader>
    </Show>
  );
}
