import { Box, Button, type NumberInputHandlers, NumberInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  numberInputSectionId,
  numberNames,
  outsideButtonName,
} from "#/src/sections/number-input-setups.ts";

export function NumberInputSection() {
  const [degrees, setDegrees] = createSignal<number | string>(20);
  let counter: NumberInputHandlers | undefined;
  return (
    <Box component="section" id={numberInputSectionId} aria-label="NumberInput">
      <Stack>
        <NumberInput label={numberNames.plain} rootRef={refOf("NumberInput")} min={0} max={8} />
        <NumberInput
          label={numberNames.price}
          defaultValue={1234.5}
          decimalScale={2}
          fixedDecimalScale
          prefix="$"
          step={0.25}
          thousandSeparator
        />
        <NumberInput
          label={numberNames.portion}
          controlsPosition="sides"
          defaultValue={2}
          min={1}
          max={20}
          stepHoldDelay={400}
          stepHoldInterval={80}
        />
        <NumberInput
          label={numberNames.held}
          description={`The app holds ${degrees() === "" ? "nothing" : degrees()}`}
          suffix=" °C"
          value={degrees()}
          onChange={(next) => setDegrees(typeof next === "bigint" ? Number(next) : next)}
        />
        <NumberInput
          label={numberNames.strict}
          clampBehavior="strict"
          max={100}
          min={0}
          suffix="%"
        />
        <NumberInput<bigint>
          label={numberNames.serial}
          defaultValue={9007199254740993n}
          hideControls
        />
        <NumberInput
          label={numberNames.outside}
          defaultValue={0}
          handlersRef={(handlers) => {
            counter = handlers;
          }}
          readonly
        />
        <Button onClick={() => counter?.increment()}>{outsideButtonName}</Button>
        <NumberInput label={numberNames.disabled} defaultValue={5} disabled />
      </Stack>
    </Box>
  );
}

placeOnPage(NumberInputSection, 133.5);
