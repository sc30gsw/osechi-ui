import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isElement } from "#/src/internal-node.ts";

const editable = "input, textarea, [contenteditable]:not([contenteditable=false])";

/**
 * Stops what a browser starts on its own when the pointer goes down and moves. It sends no
 * `mousemove` or `mouseup` during its own drag of selected text, an image or a link, so a gesture
 * that let one start would never hear its end.
 */
export function holdNativeGestures(page: Document): () => void {
  return disposeAll([
    watchEvents(page, ["selectstart"], (event) => {
      if (isElement(event.target) && event.target.closest(editable)) return;
      event.preventDefault();
    }),
    watchEvents(page, ["dragstart"], (event) => event.preventDefault()),
  ]);
}
