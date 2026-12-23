import { Box, Button, Group } from "@osechi/core";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { Rendered } from "#/src/internal-rendered.tsx";
import type { ConfirmLabels, ConfirmModalProps, ConfirmPress } from "#/src/types.ts";

type ConfirmContentProps = {
  readonly settings: ConfirmModalProps;
  readonly providerLabels: ConfirmLabels | undefined;
  readonly close: () => void;
};

export function ConfirmContent(props: ConfirmContentProps): JSX.Element {
  const given = () => Boolean(props.settings.children);
  const labels = () => props.settings.labels ?? props.providerLabels;
  const cancel = (event: ConfirmPress) => {
    const { cancelProps, onCancel, closeOnCancel = true } = props.settings;
    cancelProps?.onClick?.(event);
    onCancel?.();
    if (closeOnCancel) props.close();
  };
  const confirm = (event: ConfirmPress) => {
    const { confirmProps, onConfirm, closeOnConfirm = true } = props.settings;
    confirmProps?.onClick?.(event);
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
