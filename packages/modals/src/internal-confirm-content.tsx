import { Box, Button, Group } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Rendered } from "#/src/internal-rendered.tsx";
import type { ConfirmLabels, ConfirmModalProps } from "#/src/types.ts";

type ConfirmContentProps = {
  readonly settings: ConfirmModalProps;
  readonly providerLabels: ConfirmLabels | undefined;
  readonly close: () => void;
};

type Press = MouseEvent & { currentTarget: HTMLButtonElement; target: Element };

function callOnClick(onClick: unknown, event: Press): void {
  if (typeof onClick === "function") Reflect.apply(onClick, event.currentTarget, [event]);
}

export function ConfirmContent(props: ConfirmContentProps): JSX.Element {
  const given = () => Boolean(props.settings.children);
  const labels = () => props.settings.labels ?? props.providerLabels;
  const cancel = (event: Press) => {
    const { cancelProps, onCancel, closeOnCancel = true } = props.settings;
    callOnClick(cancelProps?.onClick, event);
    onCancel?.();
    if (closeOnCancel) props.close();
  };
  const confirm = (event: Press) => {
    const { confirmProps, onConfirm, closeOnConfirm = true } = props.settings;
    callOnClick(confirmProps?.onClick, event);
    onConfirm?.();
    if (closeOnConfirm) props.close();
  };
  return (
    <>
      <Show when={given()}>
        <Box mb="md">
          <Rendered content={props.settings.children} />
        </Box>
      </Show>
      <Group mt={given() ? 0 : "md"} justify="flex-end" {...props.settings.groupProps}>
        <Button variant="default" {...props.settings.cancelProps} onClick={cancel}>
          <Rendered content={props.settings.cancelProps?.children ?? labels()?.cancel} />
        </Button>
        <Button {...props.settings.confirmProps} onClick={confirm}>
          <Rendered content={props.settings.confirmProps?.children ?? labels()?.confirm} />
        </Button>
      </Group>
    </>
  );
}
