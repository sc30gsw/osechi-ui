import { Checkbox, Pill } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

const all = ["Green tea", "Rice cakes", "Seaweed"] as const;

export function PillSection() {
  const [chosen, setChosen] = createSignal<readonly string[]>(all);
  const [locked, setLocked] = createSignal(false);
  const [onOneLine, setOnOneLine] = createSignal(false);
  return (
    <section id="pill" aria-label="Pill">
      <h2>Pill</h2>
      <Pill.Group
        ref={refOf("PillGroup")}
        disabled={locked()}
        wrap={!onOneLine()}
        maw={300}
        data-testid="pills"
      >
        <Pill ref={refOf("Pill")}>In the box</Pill>
        <For each={chosen()}>
          {(item) => (
            <Pill
              withRemoveButton
              onRemove={() => setChosen((held) => held.filter((each) => each !== item))}
              removeButtonProps={{ "aria-label": `Remove ${item}` }}
            >
              {item}
            </Pill>
          )}
        </For>
      </Pill.Group>
      <Checkbox
        label="Lock the box"
        checked={locked()}
        onChange={(event) => setLocked(event.currentTarget.checked)}
      />
      <Checkbox
        label="Keep it on one line"
        checked={onOneLine()}
        onChange={(event) => setOnOneLine(event.currentTarget.checked)}
      />
      <button type="button" onClick={() => setChosen(all)}>
        Put everything back
      </button>
    </section>
  );
}

placeOnPage(PillSection, 507);
