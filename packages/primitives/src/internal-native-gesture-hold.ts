import { disposeAll, watchEvents } from "#/src/internal-listener.ts";
import { isDocument, isElement, isShadowRoot } from "#/src/internal-node.ts";

const editable = "input, textarea, [contenteditable]:not([contenteditable=false])";

/**
 * A browser sends no `mousemove` or `mouseup` during its own drag of selected text, an image or a
 * link, so a gesture that listens to mouse events would never hear its end. A `selectstart` does
 * not leave the shadow root it starts in, so each root that `press` went through is held.
 * `onDragStart` takes the place of refusing the browser's drag. It runs at each root, where the
 * event's `target` is the host of the root inside it, so read what is dragged from the path.
 */
export function holdNativeGestures(
  press: Event,
  onDragStart: (event: DragEvent) => void = (event) => event.preventDefault(),
): () => void {
  const roots = press.composedPath().filter((node) => isDocument(node) || isShadowRoot(node));
  return disposeAll(
    roots.flatMap((root) => [
      watchEvents(root, ["selectstart"], (event) => {
        const inField = event
          .composedPath()
          .some((node) => isElement(node) && node.matches(editable));
        if (!inField) event.preventDefault();
      }),
      watchEvents(root, ["dragstart"], onDragStart),
    ]),
  );
}
