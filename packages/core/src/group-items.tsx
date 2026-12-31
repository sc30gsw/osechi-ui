import type { JSX } from "@solidjs/web";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";

export type GroupItemsProps = {
  readonly id: string | undefined;
  readonly children: JSX.Element;
  readonly role?: "group" | "radiogroup";
  readonly invalid?: boolean;
  readonly required?: boolean;
  readonly readOnly?: boolean;
  readonly ref?: (element: HTMLDivElement) => void;
};

export function GroupItems(props: GroupItemsProps): JSX.Element {
  const field = useInputWrapper()?.claim({
    id: () => props.id,
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  return (
    <div
      ref={props.ref}
      role={props.role ?? "group"}
      id={field?.id()}
      aria-labelledby={field?.labelledBy()}
      aria-describedby={field?.describedBy()}
      aria-invalid={props.invalid ? "true" : undefined}
      aria-required={props.required ? "true" : undefined}
      aria-readonly={props.readOnly ? "true" : undefined}
    >
      {props.children}
    </div>
  );
}
