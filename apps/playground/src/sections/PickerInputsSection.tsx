import { Button } from "@osechi/core";
import {
  createDatePickerInput,
  createMonthPickerInput,
  createQuarterPickerInput,
  createWeekPickerInput,
  createYearPickerInput,
  DatePickerInput,
  type DatePickerInputProps,
  MonthPickerInput,
  PickerInputBase,
  QuarterPickerInput,
  WeekPickerInput,
  YearPickerInput,
} from "@osechi/dates";
import { createSignal, createStore, For, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  deliveryTimes,
  inFull,
  inMarch,
  lastClosedName,
  pickerInputActions,
  pickerInputNames,
  pickerInputSettings,
  pickerInputsFormId,
  pickerInputsPortalId,
  pickerInputsSectionId,
  stayRanges,
  toldName,
} from "#/src/sections/picker-inputs-setups.ts";

type ClearSectionMode = NonNullable<DatePickerInputProps["clearSectionMode"]>;

const clearSectionModes = ["both", "clear", "rightSection"] as const satisfies ClearSectionMode[];

const portalProps = { target: `#${pickerInputsPortalId}` };

export function PickerInputsSection() {
  const visit = createDatePickerInput(inMarch);
  const week = createWeekPickerInput(inMarch);
  const month = createMonthPickerInput(inMarch);
  const quarter = createQuarterPickerInput(inMarch);
  const year = createYearPickerInput(inMarch);
  const [settings, setSettings] = createStore({
    isModal: true,
    waits: true,
    sorts: true,
    closes: true,
    readOnly: false,
    longWeek: false,
  });
  const [mode, setMode] = createSignal<ClearSectionMode>("both");
  const [told, setTold] = createSignal("");
  const [lastClosed, setLastClosed] = createSignal("");
  const [delivery, setDelivery] = createSignal<string | null>(null);
  const [chosen, setChosen] = createSignal<string | null>(null);
  const [isDeliveryOpen, setDeliveryOpen] = createSignal(false);
  const [sent, setSent] = createSignal<readonly (readonly [string, string])[]>([]);
  const tell = (value: unknown) => setTold(JSON.stringify(value));
  const textOf = (value: string | null) =>
    deliveryTimes.find((each) => each.value === value)?.text ?? "";
  const Setting = (props: { of: keyof typeof settings }) => (
    <label>
      <input
        type="checkbox"
        checked={settings[props.of]}
        onChange={(event) => {
          const { checked } = event.currentTarget;
          setSettings((all) => {
            all[props.of] = checked;
          });
        }}
      />
      {pickerInputSettings[props.of]}
    </label>
  );

  return (
    <section id={pickerInputsSectionId} aria-label="Picker inputs">
      <h2>DatePickerInput, WeekPickerInput, MonthPickerInput and the others</h2>
      <DatePickerInput
        rootRef={refOf("DatePickerInput")}
        controller={visit}
        label={pickerInputNames.visit}
        popoverProps={{ portalProps }}
        placeholder="Pick a day"
        name={pickerInputNames.visit}
        form={pickerInputsFormId}
        clearable
        clearButtonProps={{ "aria-label": pickerInputActions.clear }}
        clearSectionMode={mode()}
        rightSection="◷"
        readOnly={settings.readOnly}
        class="danger"
        onChange={tell}
        onDropdownClose={() => setLastClosed(pickerInputNames.visit)}
      />
      <Setting of="readOnly" />
      <label>
        {pickerInputSettings.clearSectionMode}
        <select
          aria-label={pickerInputSettings.clearSectionMode}
          onChange={(event) => {
            const next = clearSectionModes.find((each) => each === event.currentTarget.value);
            if (next !== undefined) setMode(next);
          }}
        >
          <For each={clearSectionModes}>{(each) => <option>{each}</option>}</For>
        </select>
      </label>
      <button type="button" onClick={() => visit.openDropdown()}>
        {pickerInputActions.openVisit}
      </button>
      <DatePickerInput
        {...inMarch}
        type="range"
        label={pickerInputNames.stay}
        placeholder="Pick the days"
        valueFormat="YYYY/MM/DD"
        labelSeparator="to"
        presets={stayRanges}
        popoverProps={{ portalProps, shadow: "md" }}
        name={pickerInputNames.stay}
        form={pickerInputsFormId}
        closeOnChange={settings.closes}
        onChange={tell}
        onDropdownClose={() => setLastClosed(pickerInputNames.stay)}
      />
      <Setting of="closes" />
      <DatePickerInput
        {...inMarch}
        type="multiple"
        label={pickerInputNames.days}
        placeholder="Pick the days"
        valueFormat="MMM D"
        dropdownType={settings.isModal ? "modal" : "popover"}
        popoverProps={{ portalProps }}
        modalProps={{ portalProps, radius: "lg" }}
        applyOnSubmit={settings.waits}
        sortDates={settings.sorts}
        submitButtonLabel="Take these days"
        submitButtonProps={{ variant: "filled" }}
        name={pickerInputNames.days}
        form={pickerInputsFormId}
        onChange={tell}
        onDropdownClose={() => setLastClosed(pickerInputNames.days)}
      />
      <Setting of="isModal" />
      <Setting of="waits" />
      <Setting of="sorts" />
      <WeekPickerInput
        rootRef={refOf("WeekPickerInput")}
        controller={week}
        label={pickerInputNames.week}
        popoverProps={{ portalProps }}
        valueFormatter={settings.longWeek ? inFull : undefined}
        onChange={tell}
      />
      <Setting of="longWeek" />
      <button type="button" onClick={() => week.setDropdownOpened(true)}>
        {pickerInputActions.openWeek}
      </button>
      <MonthPickerInput
        rootRef={refOf("MonthPickerInput")}
        controller={month}
        label={pickerInputNames.month}
        popoverProps={{ portalProps, closeOnClickOutside: false }}
        onChange={tell}
      />
      <button type="button" onClick={() => month.toggleDropdown()}>
        {pickerInputActions.toggleMonth}
      </button>
      <QuarterPickerInput
        rootRef={refOf("QuarterPickerInput")}
        controller={quarter}
        label={pickerInputNames.quarter}
        popoverProps={{ portalProps }}
        onChange={tell}
      />
      <button type="button" onClick={() => quarter.openDropdown()}>
        {pickerInputActions.openQuarter}
      </button>
      <YearPickerInput
        rootRef={refOf("YearPickerInput")}
        controller={year}
        label={pickerInputNames.year}
        popoverProps={{ portalProps }}
        onChange={tell}
      />
      <button
        type="button"
        onClick={() => {
          year.openDropdown();
          year.nextDecade();
        }}
      >
        {pickerInputActions.nextYears}
      </button>
      <PickerInputBase
        rootRef={refOf("PickerInputBase")}
        label={pickerInputNames.delivery}
        popoverProps={{ portalProps }}
        modalProps={{ portalProps }}
        placeholder="Choose the time"
        radius="lg"
        type="default"
        value={delivery()}
        withTime
        withPresets
        formattedValue={textOf(delivery())}
        dropdownType={settings.isModal ? "modal" : "popover"}
        dropdownOpened={isDeliveryOpen()}
        onDropdownChange={(opened) => {
          setChosen(delivery());
          setDeliveryOpen(opened);
        }}
        clearable
        clearButtonProps={{ "aria-label": `${pickerInputActions.clear}: delivery` }}
        shouldClear={Boolean(delivery())}
        onClear={() => setDelivery(null)}
        submitDisabled={!chosen()}
        onDropdownSubmit={() => {
          setDelivery(chosen());
          setDeliveryOpen(false);
        }}
        name={pickerInputNames.delivery}
        form={pickerInputsFormId}
      >
        <For each={deliveryTimes}>
          {(time) => (
            <Button
              variant="default"
              aria-pressed={chosen() === time.value ? "true" : "false"}
              onClick={() => {
                setChosen(time.value);
                if (settings.isModal) return;
                setDelivery(time.value);
                setDeliveryOpen(false);
              }}
            >
              {time.text}
            </Button>
          )}
        </For>
      </PickerInputBase>
      <form
        id={pickerInputsFormId}
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            [...new FormData(event.currentTarget)].flatMap(([name, text]) =>
              typeof text === "string" ? [[name, text] as const] : [],
            ),
          );
        }}
      >
        <button type="submit">{pickerInputActions.send}</button>
      </form>
      <Show when={sent().length > 0}>
        <dl>
          <For each={sent()}>
            {([name, text]) => (
              <div>
                <dt>{name}</dt>
                <dd>{text}</dd>
              </div>
            )}
          </For>
        </dl>
      </Show>
      <output aria-label={toldName}>{told()}</output>
      <output aria-label={lastClosedName}>{lastClosed()}</output>
      <div id={pickerInputsPortalId} />
    </section>
  );
}

placeOnPage(PickerInputsSection, 139.7);
