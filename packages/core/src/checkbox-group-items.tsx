import type { ComponentProps, JSX } from "@solidjs/web";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";

type CheckboxGroupItemsProps = {
  readonly id: string | undefined;
  readonly name: string | undefined;
  readonly value: string;
  readonly inputProps: ComponentProps<"input"> | undefined;
  readonly children: JSX.Element;
};

export function CheckboxGroupItems(props: CheckboxGroupItemsProps): JSX.Element {
  const field = useInputWrapper()?.claim?.({
    id: () => props.id,
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  return (
    <>
      <div
        role="group"
        id={field?.id()}
        aria-labelledby={field?.labelledBy()}
        aria-describedby={field?.describedBy()}
      >
        {props.children}
      </div>
      <input type="hidden" name={props.name} value={props.value} {...props.inputProps} />
    </>
  );
}
