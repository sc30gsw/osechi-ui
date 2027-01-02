import { createDateInput, DateInput } from "@osechi/dates";
import { createSignal } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  dateInputActions,
  dateInputFormId,
  dateInputNames,
  dateInputPortalId,
  dateInputSectionId,
  dateInputSettings,
  inSlashes,
  readWord,
  releaseBounds,
  releasePresets,
  toldName,
} from "#/src/sections/date-input-setups.ts";

const portalProps = { target: `#${dateInputPortalId}` };

export function DateInputSection() {
  const arrival = createDateInput({ defaultDate: "2026-03-14" });
  const [told, setTold] = createSignal("");
  const [sent, setSent] = createSignal("");
  const [fixes, setFixes] = createSignal(true);
  const [readOnly, setReadOnly] = createSignal(false);
  const [meeting, setMeeting] = createSignal<string | null>("2026-03-14 09:30:00");
  const tell = (value: string | null) => setTold(JSON.stringify(value));

  return (
    <section id={dateInputSectionId} aria-label="Date input">
      <h2>DateInput</h2>
      <DateInput
        rootRef={refOf("DateInput")}
        controller={arrival}
        label={dateInputNames.arrival}
        placeholder="March 14, 2026"
        popoverProps={{ portalProps }}
        name={dateInputNames.arrival}
        form={dateInputFormId}
        clearable
        clearButtonProps={{ "aria-label": dateInputActions.clear }}
        clearSectionMode="both"
        rightSection="◷"
        fixOnBlur={fixes()}
        readOnly={readOnly()}
        class="danger"
        onChange={tell}
      />
      <label>
        <input
          type="checkbox"
          checked={fixes()}
          onChange={(event) => setFixes(event.currentTarget.checked)}
        />
        {dateInputSettings.fixes}
      </label>
      <label>
        <input
          type="checkbox"
          checked={readOnly()}
          onChange={(event) => setReadOnly(event.currentTarget.checked)}
        />
        {dateInputSettings.readOnly}
      </label>
      <button type="button" onClick={() => arrival.openDropdown()}>
        {dateInputActions.open}
      </button>
      <DateInput
        {...releaseBounds}
        label={dateInputNames.release}
        description="Spring, June, or a day between March and June"
        popoverProps={{ portalProps }}
        defaultValue="2026-04-01"
        valueFormat={inSlashes}
        dateParser={readWord}
        allowDeselect
        presets={releasePresets}
        onChange={tell}
      />
      <DateInput
        label={dateInputNames.meeting}
        popoverProps={{ portalProps }}
        value={meeting()}
        withTime
        valueFormat="YYYY-MM-DD HH:mm"
        onChange={(value) => {
          setMeeting(value);
          tell(value);
        }}
      />
      <p>
        {toldName}: <output aria-label={toldName}>{told()}</output>
      </p>
      <form
        id={dateInputFormId}
        onSubmit={(event) => {
          event.preventDefault();
          const text = new FormData(event.currentTarget).get(dateInputNames.arrival);
          setSent(typeof text === "string" ? text : "");
        }}
      >
        <button type="submit">{dateInputActions.send}</button>
      </form>
      <p data-sent="">{sent()}</p>
      <div id={dateInputPortalId} />
    </section>
  );
}

placeOnPage(DateInputSection, 139.8);
