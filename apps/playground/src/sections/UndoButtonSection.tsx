import { UndoButton } from "@osechi/animated";
import { createSignal, For } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import {
  undoButtonNames,
  undoButtonSectionId,
  undoButtonSettings,
} from "#/src/sections/undo-button-setups.ts";
import { placeOnPage } from "#/src/section-order.ts";

export function UndoButtonSection() {
  const [letter, setLetter] = createSignal("in the inbox");
  const [invoice, setInvoice] = createSignal("a draft");
  const [isPostShown, setIsPostShown] = createSignal(true);
  const [presses, setPresses] = createSignal(0);
  const [given, setGiven] = createSignal<readonly string[]>([]);
  const settings = () =>
    Object.assign(
      {},
      ...undoButtonSettings
        .filter(({ name }) => given().includes(name))
        .map((setting) => setting.given),
    );

  return (
    <section id={undoButtonSectionId} aria-label="UndoButton">
      <h2>UndoButton</h2>
      <div role="group" aria-label={undoButtonNames.letter}>
        <UndoButton
          ref={refOf("UndoButton")}
          undoLabel="Undo"
          settledLabel="Archived"
          onAct={() => setLetter("about to be archived")}
          onUndo={() => setLetter("in the inbox")}
          onSettle={() => setLetter("in the archive")}
        >
          Archive
        </UndoButton>
        <output>The letter is {letter()}.</output>
      </div>
      <div role="group" aria-label={undoButtonNames.invoice}>
        <UndoButton
          once
          undoDuration={1500}
          undoLabel="Do not send"
          settledLabel="Sent"
          classes={{ root: "danger" }}
          onAct={() => setInvoice("about to be sent")}
          onUndo={() => setInvoice("a draft")}
          onSettle={() => setInvoice("sent")}
        >
          Send the invoice
        </UndoButton>
        <output>The invoice is {invoice()}.</output>
      </div>
      <div role="group" aria-label={undoButtonNames.post}>
        <UndoButton
          variant="default"
          undoDuration={Infinity}
          undoLabel="Show it again"
          onAct={() => setIsPostShown(false)}
          onUndo={() => setIsPostShown(true)}
        >
          Hide the post
        </UndoButton>
        <p hidden={!isPostShown()}>Our shop is closed on Monday.</p>
      </div>
      <div dir="rtl" role="group" aria-label={undoButtonNames.rightToLeft}>
        <UndoButton undoLabel="تراجع" onAct={() => {}} onUndo={() => {}}>
          أرشفة
        </UndoButton>
      </div>
      <div role="group" aria-label={undoButtonNames.settings}>
        <For each={undoButtonSettings}>
          {({ name }) => (
            <label>
              <input
                type="checkbox"
                checked={given().includes(name)}
                onChange={(event) => {
                  const { checked } = event.currentTarget;
                  setGiven((names) =>
                    checked ? [...names, name] : names.filter((other) => other !== name),
                  );
                }}
              />
              {name}
            </label>
          )}
        </For>
        <UndoButton
          undoLabel="Undo"
          onAct={() => setPresses((count) => count + 1)}
          onUndo={() => setPresses((count) => count - 1)}
          {...settings()}
        >
          Add one
        </UndoButton>
        <output>{presses()}</output>
      </div>
    </section>
  );
}

placeOnPage(UndoButtonSection, 520);
