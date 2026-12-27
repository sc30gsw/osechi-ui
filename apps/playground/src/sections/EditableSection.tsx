import { createEditable, Editable } from "@osechi/core";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { placeOnPage } from "#/src/section-order.ts";
import {
  editableNames,
  editableSectionId,
  emptyDrink,
  firstCups,
  firstDrink,
  firstNote,
} from "#/src/sections/editable-setups.ts";

const switches = ["dblclick", "keepsOnBlur", "locked"] as const;

export function EditableSection() {
  const [on, setOn] = createSignal<readonly (typeof switches)[number][]>([]);
  const [told, setTold] = createSignal("");
  const given = (name: (typeof switches)[number]) => on().includes(name);
  const [cups, setCups] = createSignal(firstCups);
  const [counting, setCounting] = createSignal(false);
  const [soldOut, setSoldOut] = createSignal(false);
  let order: HTMLButtonElement | undefined;
  const drink = createEditable({
    defaultValue: firstDrink,
    activationMode: () => (given("dblclick") ? "dblclick" : "focus"),
    submitMode: () => (given("keepsOnBlur") ? "enter" : "both"),
    readOnly: () => given("locked"),
    onValueCommit: (value) => setTold(`Submitted: ${value}`),
    onValueRevert: (value) => setTold(`Cancelled: ${value}`),
  });
  return (
    <section id={editableSectionId} aria-label="Editable">
      <h2>Editable</h2>
      <Editable
        ref={refOf("Editable")}
        controller={drink}
        aria-label={editableNames.label}
        placeholder={emptyDrink}
      >
        <Editable.Area ref={refOf("EditableArea")}>
          <Editable.Preview ref={refOf("EditablePreview")} />
          <Editable.Input ref={refOf("EditableInput")} />
        </Editable.Area>
        <Editable.Control ref={refOf("EditableControl")}>
          <Editable.EditTrigger ref={refOf("EditableEditTrigger")}>Edit</Editable.EditTrigger>
          <Editable.SubmitTrigger ref={refOf("EditableSubmitTrigger")}>Save</Editable.SubmitTrigger>
          <Editable.CancelTrigger ref={refOf("EditableCancelTrigger")}>
            Cancel
          </Editable.CancelTrigger>
        </Editable.Control>
      </Editable>
      <div>
        <button
          type="button"
          disabled={drink.editing()}
          onClick={() => {
            drink.setValue("");
          }}
        >
          {editableNames.rename}
        </button>{" "}
        <output aria-label={editableNames.told}>{told()}</output>
      </div>
      <Editable
        multiline
        autosize
        minRows={2}
        maxRows={6}
        defaultValue={firstNote}
        defaultEditing={false}
        activationMode="click"
        submitMode="both"
        selectOnFocus
        onValueCommit={(value) => setTold(`Submitted: ${value}`)}
        onValueRevert={(value) => setTold(`Cancelled: ${value}`)}
        aria-label={editableNames.note}
        style={{ width: "20rem" }}
      >
        <Editable.Preview />
        <Editable.Textarea ref={refOf("EditableTextarea")} />
      </Editable>
      <form onSubmit={(event) => event.preventDefault()}>
        <Editable
          aria-label={editableNames.cups}
          name="cups"
          required
          maxLength={3}
          value={cups()}
          onChange={(value) => setCups(value.replaceAll(/[^0-9]/g, ""))}
          editing={counting()}
          onEditingChange={(editing) => setCounting(editing)}
          disabled={soldOut()}
          readOnly={given("locked")}
          finalFocusRef={() => order}
        />{" "}
        <button
          type="submit"
          ref={(element) => {
            order = element;
          }}
        >
          {editableNames.order}
        </button>
        <label>
          <input
            type="checkbox"
            checked={soldOut()}
            onChange={(event) => setSoldOut(event.currentTarget.checked)}
          />
          {editableNames.soldOut}
        </label>
      </form>
      <div role="group" aria-label={editableNames.settings}>
        <For each={switches}>
          {(name) => (
            <label>
              <input
                type="checkbox"
                checked={given(name)}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  setOn((held) =>
                    checked ? [...held, name] : held.filter((each) => each !== name),
                  );
                }}
              />
              {editableNames[name]}
            </label>
          )}
        </For>
      </div>
    </section>
  );
}

placeOnPage(EditableSection, 504);
