import { Button, createTheme, IconButton, OsechiProvider, Stack } from "@osechi/core";
import { TimeInput } from "@osechi/dates";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  openPicker,
  timeInputLimits,
  timeInputNames,
  timeInputSectionId,
  timeInputToggles,
} from "#/src/sections/time-input-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const theme = createTheme({
  components: { TimeInput: { defaultProps: { size: "lg", withSeconds: true } } },
});

function ClockIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      aria-hidden="true"
    >
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 4.5V8l2.5 1.5" />
    </svg>
  );
}

export function TimeInputSection() {
  let picked: HTMLInputElement | undefined;
  const { has, flip } = createToggles<(typeof timeInputToggles)[number]>([]);
  const [time, setTime] = createSignal("12:00");
  const [heard, setHeard] = createSignal("");
  return (
    <section id={timeInputSectionId} aria-label="TimeInput">
      <h2>TimeInput</h2>
      <form style={{ "max-width": "24rem" }}>
        <Stack>
          <TimeInput
            rootRef={refOf("TimeInput")}
            label={timeInputNames.live}
            description="The browser draws the fields"
            value={time()}
            onChange={(event) => {
              setTime(event.currentTarget.value);
              setHeard(event.currentTarget.value);
            }}
            minTime={has("Hold it to 10:00 or later") ? timeInputLimits.min : undefined}
            maxTime={has("Hold it to 18:00 or earlier") ? timeInputLimits.max : undefined}
            withSeconds={has("Ask for the seconds")}
            disabled={has("Turn the input off")}
            error={has("Show the error") ? "We are closed then" : undefined}
            variant={has("Fill the input") ? "filled" : "default"}
            size={has("Enlarge the input") ? "xl" : "sm"}
          />
          <p>
            Last heard: <output>{heard()}</output>
          </p>
          <TimeInput label={timeInputNames.form} name="visit" defaultValue="09:15" />
          <TimeInput
            ref={(input) => {
              picked = input;
            }}
            label={timeInputNames.picked}
            defaultValue="18:00"
            rightSectionPointerEvents="all"
            rightSection={
              <IconButton
                variant="subtle"
                color="gray"
                aria-label={openPicker}
                onClick={() => picked?.showPicker()}
              >
                <ClockIcon />
              </IconButton>
            }
          />
          <OsechiProvider theme={theme} withCssVariables={false}>
            <TimeInput label={timeInputNames.themed} defaultValue="09:15:30" />
          </OsechiProvider>
          <Button type="reset">Bring the first times back</Button>
        </Stack>
      </form>
      <ToggleButtons names={timeInputToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(TimeInputSection, 136);
