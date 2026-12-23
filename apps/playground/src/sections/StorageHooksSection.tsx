import {
  createHash,
  createLocalStorage,
  createSessionStorage,
  readLocalStorageValue,
} from "@osechi/primitives";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const chapters = ["install", "usage"] as const;

function noteKey(owner: string): string {
  return `osechi-note-${owner}`;
}

function NotePreview(props: { owner: string; follows: boolean }) {
  const [note] = createLocalStorage({
    key: () => noteKey(props.owner),
    defaultValue: "No note yet",
    sync: () => props.follows,
  });
  return (
    <p>
      Preview, another component on the same key:{" "}
      <output data-testid="storage-hooks-preview">{note()}</output>
    </p>
  );
}

export function StorageHooksSection() {
  const [owner, setOwner] = createSignal("work");
  const [follows, setFollows] = createSignal(true);
  const [readNow, setReadNow] = createSignal("not read yet");
  const [note, setNote, removeNote] = createLocalStorage({
    key: () => noteKey(owner()),
    defaultValue: "No note yet",
  });
  const [step, setStep, restart] = createSessionStorage({
    key: "osechi-checkout-step",
    defaultValue: 1,
  });
  const [hash, setHash] = createHash();

  return (
    <section id="storage-hooks" aria-labelledby="storage-hooks-heading">
      <h2 id="storage-hooks-heading">Storage hooks</h2>
      <div role="group" aria-label="createLocalStorage">
        <label>
          Note of{" "}
          <select value={owner()} onChange={(event) => setOwner(event.currentTarget.value)}>
            <option value="work">work</option>
            <option value="home">home</option>
          </select>
        </label>
        <label>
          Note <input value={note()} onInput={(event) => setNote(event.currentTarget.value)} />
        </label>
        <button type="button" onClick={removeNote}>
          Remove the note
        </button>
        <label>
          <input
            type="checkbox"
            checked={follows()}
            onChange={(event) => setFollows(event.currentTarget.checked)}
          />
          sync the preview
        </label>
        <NotePreview owner={owner()} follows={follows()} />
        <button
          type="button"
          onClick={() =>
            setReadNow(
              readLocalStorageValue({ key: noteKey(owner()), defaultValue: "nothing stored" }),
            )
          }
        >
          Read the stored note once
        </button>
        <p>
          Read once: <output data-testid="storage-hooks-read">{readNow()}</output>
        </p>
      </div>
      <div role="group" aria-label="createSessionStorage">
        <button type="button" onClick={() => setStep((current) => current + 1)}>
          Next step
        </button>
        <button type="button" onClick={restart}>
          Start over
        </button>
        <p>
          Checkout step, kept in this tab:{" "}
          <output data-testid="storage-hooks-step">{step()}</output>
        </p>
      </div>
      <div role="group" aria-label="createHash">
        {chapters.map((chapter) => (
          <button
            type="button"
            aria-pressed={hash() === `#${chapter}` ? "true" : "false"}
            onClick={() => setHash(chapter)}
          >
            Open {chapter}
          </button>
        ))}
        <p>
          Hash of the address: <output data-testid="storage-hooks-hash">{hash() || "none"}</output>
        </p>
      </div>
    </section>
  );
}

placeOnPage(StorageHooksSection, 410);
