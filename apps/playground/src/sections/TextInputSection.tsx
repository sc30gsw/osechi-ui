import { TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import { teamName, textInputSectionId } from "#/src/sections/text-input-setups.ts";

function TeamName() {
  const [refused, setRefused] = createSignal<string>();
  return (
    <TextInput
      label={teamName.label}
      error={refused()}
      onChange={(event) => {
        const { value } = event.currentTarget;
        setRefused(teamName.isRefused(value) ? teamName.reason(value) : undefined);
      }}
    />
  );
}

export function TextInputSection() {
  return (
    <section id={textInputSectionId} aria-label="TextInput">
      <TextInput aria-label="Email" type="email" placeholder="Email" rootRef={refOf("TextInput")} />
      <TextInput aria-label="Overridden input" classes={{ input: "danger" }} />
      <TextInput aria-label="Disabled input" disabled />
      <TeamName />
    </section>
  );
}

placeOnPage(TextInputSection, 130);
