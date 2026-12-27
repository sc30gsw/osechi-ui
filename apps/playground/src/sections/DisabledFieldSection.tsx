import { Button, CloseButton, IconButton, NativeSelect, Text, TextInput } from "@osechi/core";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  disabledFieldNames,
  disabledFieldSectionId,
  openings,
} from "#/src/sections/disabled-field-setups.ts";

export function DisabledFieldSection() {
  const [opened, setOpened] = createSignal(0);
  return (
    <section id={disabledFieldSectionId} aria-label="Disabled controls">
      <h2>Disabled controls</h2>
      <table>
        <tbody>
          <tr onClick={() => setOpened((count) => count + 1)}>
            <th scope="row">{disabledFieldNames.row}</th>
            <td>
              <TextInput
                aria-label={disabledFieldNames.seat}
                value="12F"
                title="The airline sets the seat"
                disabled
              />
            </td>
            <td>
              <NativeSelect
                aria-label={disabledFieldNames.meal}
                data={["Fish", "Vegetables"]}
                disabled
              />
            </td>
            <td>
              <Button title="Check in opens tomorrow" disabled>
                {disabledFieldNames.checkIn}
              </Button>
            </td>
            <td>
              <IconButton aria-label={disabledFieldNames.edit} disabled>
                ✎
              </IconButton>
            </td>
            <td>
              <CloseButton aria-label={disabledFieldNames.remove} disabled />
            </td>
          </tr>
        </tbody>
      </table>
      <Text role="status">{openings(opened())}</Text>
    </section>
  );
}

placeOnPage(DisabledFieldSection, 138);
