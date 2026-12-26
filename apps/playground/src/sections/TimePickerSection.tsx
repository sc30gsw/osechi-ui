import { Button, createTheme, OsechiProvider, Stack } from "@osechi/core";
import { TimePicker } from "@osechi/dates";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  timePickerLimits,
  timePickerNames,
  timePickerPortals,
  timePickerPresets,
  timePickerSectionId,
  timePickerToggles,
} from "#/src/sections/time-picker-setups.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const theme = createTheme({
  components: { TimePicker: { defaultProps: { size: "lg", format: "12h" } } },
});

const fieldNames = {
  hoursInputLabel: timePickerNames.hours,
  minutesInputLabel: timePickerNames.minutes,
  secondsInputLabel: timePickerNames.seconds,
  amPmInputLabel: timePickerNames.amPm,
};

export function TimePickerSection() {
  const { has, flip } = createToggles<(typeof timePickerToggles)[number]>([]);
  const [time, setTime] = createSignal("12:00");
  return (
    <section id={timePickerSectionId} aria-label="TimePicker">
      <h2>TimePicker</h2>
      <div style={{ "max-width": "24rem" }}>
        <Stack>
          <TimePicker
            {...fieldNames}
            rootRef={refOf("TimePicker")}
            label={timePickerNames.live}
            description="Type the time, or step it with the arrow keys"
            value={time()}
            onChange={(time) => setTime(time)}
            clearable
            clearButtonProps={{ "aria-label": timePickerNames.clear }}
            format={has("Use the 12-hour clock") ? "12h" : "24h"}
            withSeconds={has("Ask for the seconds")}
            withDropdown={has("Open a dropdown")}
            popoverProps={{ portalProps: { id: timePickerPortals.live, reuseTargetNode: false } }}
            min={has("Hold it to 10:00 to 18:00") ? timePickerLimits.min : undefined}
            max={has("Hold it to 10:00 to 18:00") ? timePickerLimits.max : undefined}
            disabled={has("Turn the picker off")}
            readOnly={has("Keep the time as it is")}
            error={has("Show the error") ? "We are closed then" : undefined}
          />
          <p>
            The app holds: <output>{time() || "nothing"}</output>
          </p>
          <TimePicker
            {...fieldNames}
            label={timePickerNames.presets}
            withDropdown
            presets={timePickerPresets}
            closeDropdownOnPresetSelect
            popoverProps={{
              portalProps: { id: timePickerPortals.presets, reuseTargetNode: false },
            }}
          />
          <TimePicker
            {...fieldNames}
            label={timePickerNames.duration}
            type="duration"
            defaultValue="36:15"
          />
          <form>
            <TimePicker
              {...fieldNames}
              label={timePickerNames.form}
              name="alarm"
              defaultValue="07:30"
            />
            <Button type="submit" mt="sm">
              Set the alarm
            </Button>
          </form>
          <OsechiProvider theme={theme} withCssVariables={false}>
            <TimePicker {...fieldNames} label={timePickerNames.themed} defaultValue="18:30" />
          </OsechiProvider>
        </Stack>
      </div>
      <ToggleButtons names={timePickerToggles} has={has} flip={flip} />
    </section>
  );
}

placeOnPage(TimePickerSection, 137);
