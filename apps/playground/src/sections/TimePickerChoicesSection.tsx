import { Button, Group, IconButton, Modal, SimpleGrid, Stack } from "@osechi/core";
import { createTimePicker, getTimeRange, TimePicker, type TimePickerProps } from "@osechi/dates";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  timePickerActions,
  timePickerBooking,
  timePickerChoices,
  timePickerChoicesPortal,
  timePickerChoicesSectionId,
  timePickerFieldNames as fieldNames,
  timePickerGroups,
  timePickerHints,
  timePickerListHeight,
  timePickerNames,
  timePickerOpenButton,
  timePickerPeriods,
  timePickerReach,
} from "#/src/sections/time-picker-setups.ts";

const portalProps = { target: `#${timePickerChoicesPortal}` };

const clearing = {
  clearable: true,
  clearButtonProps: { "aria-label": timePickerNames.clear },
  defaultValue: "10:30",
  rightSection: "h",
};

const splitAtH: TimePickerProps["pasteSplit"] = ({ time }) => {
  const [hours, minutes] = time.split("h").map(Number);
  return hours === undefined || minutes === undefined
    ? null
    : { hours, minutes, seconds: null, amPm: null };
};

function ReachedPicker() {
  const [said, setSaid] = createSignal("");
  let hours: HTMLElement | undefined;
  let minutes: HTMLElement | undefined;
  let seconds: HTMLElement | undefined;
  let amPm: HTMLElement | undefined;
  return (
    <div>
      <TimePicker
        {...fieldNames}
        label={timePickerChoices.reached}
        defaultValue="09:00:20"
        name="shift"
        hiddenInputProps={{ autocomplete: "off" }}
        withSeconds
        format="12h"
        secondsStep={10}
        hoursInputProps={{ title: timePickerHints.hours }}
        minutesInputProps={{ title: timePickerHints.minutes }}
        secondsInputProps={{ title: timePickerHints.seconds }}
        amPmSelectProps={{ title: timePickerHints.amPm }}
        hoursRef={(element) => {
          hours = element;
        }}
        minutesRef={(element) => {
          minutes = element;
        }}
        secondsRef={(element) => {
          seconds = element;
        }}
        amPmRef={(element) => {
          amPm = element;
        }}
        onFocus={() => setSaid(timePickerReach.entered)}
        onBlur={() => setSaid(timePickerReach.left)}
      />
      <button type="button" onClick={() => hours?.focus()}>
        {timePickerReach.hours}
      </button>
      <button type="button" onClick={() => minutes?.focus()}>
        {timePickerReach.minutes}
      </button>
      <button type="button" onClick={() => seconds?.focus()}>
        {timePickerReach.seconds}
      </button>
      <button type="button" onClick={() => amPm?.focus()}>
        {timePickerReach.amPm}
      </button>
      <output aria-label={timePickerReach.said}>{said()}</output>
    </div>
  );
}

function PickerSetFromOutside() {
  const time = createTimePicker({ defaultValue: "09:15", format: () => "12h" });
  return (
    <Stack>
      <TimePicker {...fieldNames} label={timePickerChoices.controlled} controller={time} />
      <Group>
        <Button size="xs" onClick={() => time.setValue("12:00")}>
          {timePickerActions.noon}
        </Button>
        <Button size="xs" onClick={() => time.setAmPm("pm")}>
          {timePickerActions.afternoon}
        </Button>
        <Button size="xs" onClick={() => time.setMinutes(null)}>
          {timePickerActions.open}
        </Button>
        <Button size="xs" onClick={() => time.focus("minutes")}>
          {timePickerActions.minutes}
        </Button>
        <Button size="xs" onClick={() => time.clear()}>
          {timePickerActions.clear}
        </Button>
      </Group>
      <output aria-label={timePickerActions.value}>
        {time.getValue() || timePickerActions.none}
      </output>
    </Stack>
  );
}

function PickerInAModal() {
  const [opened, setOpened] = createSignal(false);
  return (
    <div>
      <Button size="xs" onClick={() => setOpened(true)}>
        {timePickerBooking.open}
      </Button>
      <Modal
        opened={opened()}
        onClose={() => setOpened(false)}
        title={timePickerBooking.title}
        portalProps={portalProps}
        closeButtonProps={{ "aria-label": timePickerBooking.closeButton }}
      >
        <TimePicker
          {...fieldNames}
          label={timePickerBooking.time}
          withDropdown
          popoverProps={{ portalProps }}
        />
      </Modal>
    </div>
  );
}

export function TimePickerChoicesSection() {
  const [opened, setOpened] = createSignal(false);
  return (
    <section id={timePickerChoicesSectionId} aria-label="TimePicker choices">
      <h2>TimePicker choices</h2>
      <div id={timePickerChoicesPortal} />
      <SimpleGrid cols={3}>
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.held}
          withDropdown
          popoverProps={{ portalProps, opened: opened(), onChange: (next) => setOpened(next) }}
          rightSection={
            <IconButton
              aria-label={timePickerOpenButton}
              variant="subtle"
              onClick={() => setOpened(true)}
            >
              ▾
            </IconButton>
          }
          rightSectionPointerEvents="all"
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.wide}
          withDropdown
          withSeconds
          format="12h"
          popoverProps={{ portalProps, width: "target" }}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.range}
          withDropdown
          popoverProps={{ portalProps }}
          presets={getTimeRange({ startTime: "06:00", endTime: "18:00", interval: "01:30" })}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.groups}
          withDropdown
          popoverProps={{ portalProps }}
          presets={timePickerGroups}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.steps}
          defaultValue="09:00"
          hoursStep={3}
          minutesStep={15}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.labels}
          defaultValue="18:30"
          format="12h"
          amPmLabels={timePickerPeriods}
        />
        <TimePicker {...fieldNames} label={timePickerChoices.paste} pasteSplit={splitAtH} />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.empty}
          withSeconds
          hoursPlaceholder="hh"
          minutesPlaceholder="mm"
          secondsPlaceholder="ss"
        />
        <TimePicker
          {...fieldNames}
          {...clearing}
          label={timePickerChoices.both}
          clearSectionMode="both"
        />
        <TimePicker
          {...fieldNames}
          {...clearing}
          label={timePickerChoices.unit}
          clearSectionMode="rightSection"
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.digits}
          type="duration"
          withSeconds
          minHoursDigits={4}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.above}
          withDropdown
          popoverProps={{
            portalProps,
            position: "top-start",
            middlewares: { flip: false, shift: false },
          }}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.latestFirst}
          withDropdown
          popoverProps={{ portalProps }}
          reverseTimeControlsList
          maxDropdownContentHeight={timePickerListHeight}
          scrollAreaProps={{ type: "always" }}
        />
        <TimePicker
          {...fieldNames}
          label={timePickerChoices.limited}
          withDropdown
          popoverProps={{ portalProps }}
          min="10:00"
          max="18:00"
        />
        <ReachedPicker />
        <PickerSetFromOutside />
        <PickerInAModal />
      </SimpleGrid>
    </section>
  );
}

placeOnPage(TimePickerChoicesSection, 137);
