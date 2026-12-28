import { TextInput } from "@osechi/core";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { textInputSectionId } from "#/src/sections/text-input-setups.ts";

export function TextInputSection() {
  return (
    <section id={textInputSectionId} aria-label="TextInput">
      <TextInput aria-label="Email" type="email" placeholder="Email" rootRef={refOf("TextInput")} />
      <TextInput aria-label="Overridden input" classes={{ input: "danger" }} />
      <TextInput aria-label="Disabled input" disabled />
    </section>
  );
}

placeOnPage(TextInputSection, 130);
