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
    const settings = props.settings;
    settings.cancelProps?.onClick?.(event);
    settings.onCancel?.();
    if (settings.closeOnCancel ?? true) props.close();
  };
  const confirm = (event: ConfirmPress) => {
    const settings = props.settings;
    settings.confirmProps?.onClick?.(event);
    settings.onConfirm?.();
    if (settings.closeOnConfirm ?? true) props.close();
  };
  return (
    <>
      <Show when={given()}>
        <Box mb="lg">
          <Rendered content={props.settings.children} />
        </Box>
      </Show>
      <Group mt={given() ? 0 : "md"} gap="xs" justify="flex-end" {...props.settings.groupProps}>
        <Button variant="default" {...props.settings.cancelProps} onClick={cancel}>
          <Rendered content={props.settings.cancelProps?.children || labels()?.cancel} />
        </Button>
        <Button {...props.settings.confirmProps} onClick={confirm}>
          <Rendered content={props.settings.confirmProps?.children || labels()?.confirm} />
        </Button>
      </Group>
    </>
  );
}
