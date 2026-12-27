import { Checkbox, Radio, Stack, Switch } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import { readOnlyNames, readOnlySectionId } from "#/src/sections/read-only-setups.ts";

export function ReadOnlySection() {
  return (
    <section id={readOnlySectionId} aria-label="Read-only controls">
      <h2>Read-only controls</h2>
      <Stack>
        <Switch label={readOnlyNames.switch} defaultChecked readOnly />
        <Checkbox label={readOnlyNames.checkbox} defaultChecked readOnly />
        <Radio name="read-only-way" label={readOnlyNames.chosenRadio} defaultChecked readOnly />
        <Radio name="read-only-way" label={readOnlyNames.otherRadio} readOnly />
      </Stack>
    </section>
  );
}

placeOnPage(ReadOnlySection, 139.7);
