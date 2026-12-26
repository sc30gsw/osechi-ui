import { Button, Input, PinInput, Stack } from "@osechi/core";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  digitName,
  pinInputNames,
  pinInputSectionId,
  pinInputToggles,
} from "#/src/sections/pin-input-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

export function PinInputSection() {
  const { has, flip } = createToggles<(typeof pinInputToggles)[number]>([]);
  const [code, setCode] = createSignal("");
  const [asked, setAsked] = createSignal("");
  const [heard, setHeard] = createSignal<readonly string[]>([]);
  const hear = (value: string) => void setHeard((before) => [...before, value]);
  const [completed, setCompleted] = createSignal("");
  const [sent, setSent] = createSignal("");
  return (
    <section id={pinInputSectionId} aria-label="PinInput">
      <h2>PinInput</h2>
      <Stack>
        <PinInput
          rootRef={refOf("PinInput")}
          aria-label={pinInputNames.live}
          length={6}
          type="number"
          getInputProps={(index) => ({ "aria-label": digitName(index) })}
          value={code()}
          onChange={(value) => {
            hear(value);
            setAsked(value);
            if (!has("Refuse every change")) setCode(value);
          }}
          onComplete={(value) => setCompleted(value)}
          disabled={has("Turn the code off")}
          readOnly={has("Only show the code")}
          error={has("Show the error")}
          success={has("Show the success")}
          mask={has("Hide the characters")}
          variant={has("Fill the cells") ? "filled" : "default"}
          size={has("Enlarge the cells") ? "lg" : "sm"}
          gap={has("Widen the gaps") ? "lg" : "xs"}
          manageFocus={!has("Keep the focus still")}
        />
        <p>
          Asked for: <output aria-label="Asked for">{asked()}</output>
        </p>
        <p>
          Every change: <output aria-label="Every change">{heard().join(" ")}</output>
        </p>
        <p>
          Completed: <output aria-label="Completed">{completed()}</output>
        </p>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const voucher = new FormData(event.currentTarget).get("voucher");
            setSent(typeof voucher === "string" ? voucher : "");
          }}
        >
          <Input.Wrapper
            label={pinInputNames.form}
            description="Two characters are printed on the card, and two are yours"
          >
            <PinInput name="voucher" defaultValue="A7" onChange={hear} />
          </Input.Wrapper>
          <Button type="submit">Send the voucher</Button>
          <Button type="reset">Reset the form</Button>
          <p>
            Sent: <output aria-label="Sent">{sent()}</output>
          </p>
        </form>
        <ToggleButtons names={pinInputToggles} has={has} flip={flip} />
      </Stack>
    </section>
  );
}

placeOnPage(PinInputSection, 136);
