import type { JSX } from "@solidjs/web";
import { createTicket, FieldBoxContext } from "#/src/field-box.ts";
import { TargetOfferContext } from "#/src/target-field.ts";

export function AroundAField(props: { readonly children: JSX.Element }): JSX.Element {
  return (
    <FieldBoxContext value={createTicket()}>
      <TargetOfferContext value={null}>{props.children}</TargetOfferContext>
    </FieldBoxContext>
  );
}
