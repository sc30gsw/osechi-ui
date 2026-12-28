import { Checkbox, Pill, PillsInput } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function PillsInputSection() {
  const [guests, setGuests] = createSignal<readonly string[]>(["Aki", "Haru"]);
  const [typed, setTyped] = createSignal("");
  const [onlyWithFocus, setOnlyWithFocus] = createSignal(false);
  const [closed, setClosed] = createSignal(false);
  const [table, setTable] = createSignal(1);
  const nextTable = () => setTable((held) => (held % 4) + 1);
  const add = () => {
    const guest = typed().trim();
    if (guest !== "" && !guests().includes(guest)) setGuests((held) => [...held, guest]);
    setTyped("");
  };
  return (
    <section id="pills-input" aria-label="PillsInput">
      <h2>PillsInput</h2>
      <PillsInput
        rootRef={refOf("PillsInput")}
        id="guest-names"
        label="Guests"
        description="Press Enter to add a name"
        error={guests().length > 4 ? "The table has four seats" : undefined}
        maw={300}
        data-testid="guests"
      >
        <Pill.Group>
          <For each={guests()}>
            {(guest) => (
              <Pill
                withRemoveButton
                onRemove={() => setGuests((held) => held.filter((each) => each !== guest))}
                removeButtonProps={{ "aria-label": `Remove ${guest}` }}
              >
                {guest}
              </Pill>
            )}
          </For>
          <PillsInput.Field
            ref={refOf("PillsInputField")}
            disabled={closed()}
            type={onlyWithFocus() ? "auto" : "visible"}
            placeholder="Add a guest"
            value={typed()}
            onInput={(event) => setTyped(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.isComposing || event.keyCode === 229) return;
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
              if (event.key === "Backspace" && typed() === "") {
                setGuests((held) => held.slice(0, -1));
              }
            }}
          />
        </Pill.Group>
      </PillsInput>
      <Checkbox
        label="Show the text field only with focus"
        checked={onlyWithFocus()}
        onChange={(event) => setOnlyWithFocus(event.currentTarget.checked)}
      />
      <Checkbox
        label="Close the guest list"
        checked={closed()}
        onChange={(event) => setClosed(event.currentTarget.checked)}
      />
      <PillsInput label="Table" maw={300} onClick={nextTable}>
        <Pill.Group>
          <Pill>{`Table ${table()}`}</Pill>
          <PillsInput.Field
            pointer
            type="hidden"
            readonly
            onKeyDown={(event) => {
              if (event.key === "Enter") nextTable();
            }}
          />
        </Pill.Group>
      </PillsInput>
    </section>
  );
}

placeOnPage(PillsInputSection, 510);
