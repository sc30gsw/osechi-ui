import { TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function TextInputSection() {
  return (
    <>
      <TextInput aria-label="Email" type="email" placeholder="Email" rootRef={refOf("TextInput")} />
      <TextInput aria-label="Overridden input" classes={{ input: "danger" }} />
      <TextInput aria-label="Disabled input" disabled />
    </>
  );
}

placeOnPage(TextInputSection, 130);
