import type { JSX } from "@solidjs/web";
import { useInputWrapper } from "#/src/input-wrapper-context.ts";

type GroupItemsProps = {
  readonly role: "group";
  readonly id: string | undefined;
  readonly children: JSX.Element;
};

export function GroupItems(props: GroupItemsProps): JSX.Element {
  const field = useInputWrapper()?.claim?.({
    id: () => props.id,
    required: () => false,
    withAria: () => true,
    labelable: () => false,
  });
  return (
    <div
      role={props.role}
      id={field?.id()}
      aria-labelledby={field?.labelledBy()}
      aria-describedby={field?.describedBy()}
    >
      {props.children}
    </div>
  );
}
