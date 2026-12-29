import { Button, createPinInput, Group, PinInput, Stack } from "@osechi/core";
import { placeOnPage } from "#/src/section-order.ts";
import {
  pinCommandsNames,
  pinCommandsSectionId,
  sampleCode,
} from "#/src/sections/pin-input-commands-setups.ts";

export function PinInputCommandsSection() {
  const code = createPinInput({ length: 4 });
  const startAgain = () => {
    code.clear();
    code.focus(0);
  };
  return (
    <section id={pinCommandsSectionId} aria-label="PinInput from outside">
      <h2>PinInput from outside</h2>
      <Stack>
        <PinInput
          controller={code}
          type="number"
          aria-label={pinCommandsNames.group}
          ariaLabel={pinCommandsNames.cell}
        />
        <Group>
          <Button onClick={() => code.setValue(sampleCode)}>{pinCommandsNames.sample}</Button>
          <Button onClick={startAgain}>{pinCommandsNames.again}</Button>
          <Button onClick={code.focusPrevious}>{pinCommandsNames.previous}</Button>
          <Button onClick={code.focusNext}>{pinCommandsNames.next}</Button>
        </Group>
        <p>
          <output aria-label={pinCommandsNames.state}>
            {code.isComplete()
              ? `The code is ${code.value()}`
              : `${code.fieldValues().filter(Boolean).length} of ${code.length()} filled`}
          </output>
        </p>
      </Stack>
    </section>
  );
}

placeOnPage(PinInputCommandsSection, 136.6);
