import { HiddenDatesInput } from "@osechi/dates";
import { createSignal, For } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";
import {
  hiddenDatesNames,
  hiddenDatesSectionId,
  hiddenDatesSetups,
} from "#/src/sections/hidden-dates-setups.ts";

const formId = "hidden-dates-form";

export function HiddenDatesSection() {
  const [withTime, setWithTime] = createSignal(false);
  const [sent, setSent] = createSignal<readonly (readonly [string, string])[]>([]);
  return (
    <section id={hiddenDatesSectionId} aria-label="HiddenDatesInput">
      <h2>HiddenDatesInput</h2>
      <For each={hiddenDatesSetups}>
        {(setup) => <HiddenDatesInput {...setup} form={formId} withTime={withTime()} />}
      </For>
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          setSent(
            [...new FormData(event.currentTarget)].flatMap(([name, text]) =>
              typeof text === "string" ? [[name, text] as const] : [],
            ),
          );
        }}
      >
        <label>
          <input
            type="checkbox"
            checked={withTime()}
            onChange={(event) => setWithTime(event.currentTarget.checked)}
          />
          {hiddenDatesNames.withTime}
        </label>
        <button type="submit">{hiddenDatesNames.send}</button>
      </form>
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
    </section>
  );
}

placeOnPage(HiddenDatesSection, 137);
