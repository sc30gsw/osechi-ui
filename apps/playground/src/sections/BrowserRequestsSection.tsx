import {
  createClipboard,
  createEyeDropper,
  createFileDialog,
  createFullscreenDocument,
  createFullscreenElement,
} from "@osechi/primitives";
import { createSignal } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

export function BrowserRequestsSection() {
  const [multiple, setMultiple] = createSignal(true);
  const [picked, setPicked] = createSignal("none");
  const { copy, reset: clearCopy, copied, error } = createClipboard({ timeout: 4000 });
  const { supported, open: pickColor } = createEyeDropper();
  const { files, open: openFiles, reset: clearFiles } = createFileDialog({ multiple });
  const page = createFullscreenDocument();
  const picture = createFullscreenElement<HTMLDivElement>();
  const fileNames = () => Array.from(files() ?? [], (file) => file.name).join(", ");
  const pick = async () => {
    const color = await pickColor().catch(() => undefined);
    setPicked(color?.sRGBHex ?? "none");
  };

  return (
    <section id="browser-requests" aria-labelledby="browser-requests-heading">
      <h2 id="browser-requests-heading">Browser requests</h2>
      <div role="group" aria-label="createClipboard">
        <button type="button" onClick={() => copy("https://example.com/shared")}>
          {copied() ? "Copied" : "Copy the link"}
        </button>
        <button type="button" onClick={clearCopy}>
          Clear the copy
        </button>
        <p>
          Copy error: <output data-testid="copy-error">{error()?.message ?? "none"}</output>
        </p>
      </div>
      <div role="group" aria-label="createEyeDropper">
        <button type="button" onClick={pick} disabled={!supported()}>
          Pick a colour
        </button>
        <p>
          Picked colour: <output data-testid="picked-colour">{picked()}</output>
        </p>
      </div>
      <div role="group" aria-label="createFileDialog">
        <label>
          <input
            type="checkbox"
            checked={multiple()}
            onChange={(event) => setMultiple(event.currentTarget.checked)}
          />
          multiple
        </label>
        <button type="button" onClick={openFiles}>
          Choose files
        </button>
        <button type="button" onClick={clearFiles}>
          Clear the files
        </button>
        <p>
          Files: <output data-testid="picked-names">{fileNames() || "none"}</output>
        </p>
      </div>
      <div role="group" aria-label="createFullscreenElement">
        <div class="region" ref={picture.ref}>
          <button type="button" onClick={picture.toggle}>
            {picture.fullscreen() ? "Shrink the picture" : "Enlarge the picture"}
          </button>
        </div>
      </div>
      <div role="group" aria-label="createFullscreenDocument">
        <button type="button" onClick={page.toggle}>
          {page.fullscreen() ? "Leave fullscreen" : "Show the page fullscreen"}
        </button>
      </div>
    </section>
  );
}

placeOnPage(BrowserRequestsSection, 410);
