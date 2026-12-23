import { watchEvents } from "#/src/internal-listener.ts";
import { isElement } from "#/src/internal-node.ts";

const editable = "input, textarea, [contenteditable]:not([contenteditable=false])";

export function holdTextSelection(page: Document): () => void {
  return watchEvents(page, ["selectstart"], (event) => {
    if (isElement(event.target) && event.target.closest(editable)) return;
    event.preventDefault();
  });
}
