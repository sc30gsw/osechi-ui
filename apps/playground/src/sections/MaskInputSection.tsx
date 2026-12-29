import { Box, Button, MaskInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  clearButtonName,
  maskInputSectionId,
  maskNames,
} from "#/src/sections/mask-input-setups.ts";

export function MaskInputSection() {
  const [phone, setPhone] = createSignal("");
  const [postal, setPostal] = createSignal("1000001");
  let clear: (() => void) | undefined;
  return (
    <Box component="section" id={maskInputSectionId} aria-label="MaskInput">
      <Stack>
        <MaskInput
          label={maskNames.phone}
          description={phone() === "" ? "No number yet" : `The number is ${phone()}`}
          rootRef={refOf("MaskInput")}
          mask="(999) 999-9999"
          type="tel"
          onComplete={(_shown, raw) => setPhone(raw)}
        />
        <MaskInput
          label={maskNames.expiry}
          alwaysShowMask
          autoClear
          mask="99/99"
          slotChar="MM/YY"
        />
        <MaskInput
          label={maskNames.card}
          inputmode="numeric"
          mask="9999 9999 9999 9999"
          modify={(raw) => (raw.startsWith("3") ? { mask: "9999 999999 99999" } : undefined)}
          resetRef={(reset) => {
            clear = reset;
          }}
        />
        <Button onClick={() => clear?.()}>{clearButtonName}</Button>
        <MaskInput
          label={maskNames.plate}
          mask="AAA-999"
          transform={(char) => char.toUpperCase()}
        />
        <MaskInput
          label={maskNames.held}
          description={`The app holds ${postal()}`}
          mask="999-9999"
          value={postal()}
          onChange={(next) => setPostal(next)}
        />
        <MaskInput
          label={maskNames.disabled}
          defaultValue="1234567890"
          disabled
          mask="(999) 999-9999"
        />
      </Stack>
    </Box>
  );
}

placeOnPage(MaskInputSection, 133.7);
