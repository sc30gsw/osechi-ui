import { createEffect, createMemo } from "solid-js";
import { access } from "#/src/internal-access.ts";
import type { MaybeAccessor } from "#/src/types.ts";

/**
 * Sets `document.title` to `title`, with the white space around it removed, once the owner's
 * effects run, and again each time `title` changes to a different text. A title that is empty,
 * blank or `undefined`, as one still loading, leaves the document's title as it is. So does the
 * owner's disposal: the last title set stays.
 *
 * It does nothing on the server. Render a `<title>` too when the first response needs one.
 *
 * ```ts
 * createDocumentTitle(() => `${props.unread} unread messages`);
 * ```
 */
export function createDocumentTitle(title: MaybeAccessor<string | undefined>): void {
  createEffect(
    createMemo(() => access(title)),
    (current) => {
      const text = current?.trim();
      if (text) document.title = text;
    },
  );
}
