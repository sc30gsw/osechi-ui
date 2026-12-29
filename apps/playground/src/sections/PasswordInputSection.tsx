import { Box, PasswordInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  drawnToggleName,
  passwordInputSectionId,
  passwordNames,
} from "#/src/sections/password-input-setups.ts";

export function PasswordInputSection() {
  const [visible, setVisible] = createSignal(false);
  return (
    <Box component="section" id={passwordInputSectionId} aria-label="PasswordInput">
      <Stack>
        <PasswordInput label={passwordNames.plain} rootRef={refOf("PasswordInput")} />
        <PasswordInput
          label={passwordNames.held}
          autocomplete="new-password"
          visible={visible()}
          onVisibilityChange={(next) => setVisible(next)}
        />
        <PasswordInput
          label={passwordNames.repeated}
          autocomplete="new-password"
          visible={visible()}
          onVisibilityChange={(next) => setVisible(next)}
        />
        <PasswordInput
          label={passwordNames.untabbed}
          autocomplete="one-time-code"
          visibilityToggleFocusable={false}
        />
        <PasswordInput
          label={passwordNames.drawn}
          autocomplete="off"
          defaultValue="correct horse"
          defaultVisible
          visibilityToggleButtonProps={{ "aria-label": drawnToggleName, color: "blue" }}
          visibilityToggleIcon={(props) => (
            <span aria-hidden="true">{props.reveal ? "○" : "●"}</span>
          )}
        />
        <PasswordInput label={passwordNames.disabled} defaultValue="correct horse" disabled />
      </Stack>
    </Box>
  );
}

placeOnPage(PasswordInputSection, 133);
