import { clearButtonTarget } from "#/src/field-right-section.tsx";
import { InputClearButton, type InputClearButtonProps } from "#/src/InputClearButton.tsx";

type FileClearButtonProps = {
  readonly given: InputClearButtonProps | undefined;
  readonly onClick: (event: MouseEvent) => void;
  readonly unstyled: boolean | undefined;
};

export function FileClearButton(props: FileClearButtonProps) {
  return (
    <InputClearButton
      mih={24}
      miw={24}
      unstyled={props.unstyled}
      {...props.given}
      class={[props.unstyled ? undefined : clearButtonTarget, props.given?.class]}
      aria-label={props.given?.["aria-label"] ?? "Clear"}
      onClick={props.onClick}
    />
  );
}
