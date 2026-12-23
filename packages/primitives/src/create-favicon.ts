import { createEffect, createMemo } from "solid-js";
import { access } from "#/src/internal-access.ts";
import type { MaybeAccessor } from "#/src/types.ts";

const mimeTypes = {
  ico: "image/x-icon",
  png: "image/png",
  svg: "image/svg+xml",
  gif: "image/gif",
} as const;

function mimeTypeOf(url: string): string | undefined {
  const extension = url.slice(url.lastIndexOf(".") + 1).toLowerCase();
  return Object.hasOwn(mimeTypes, extension)
    ? mimeTypes[extension as keyof typeof mimeTypes]
    : undefined;
}

function pageIcon(): HTMLLinkElement {
  for (const icon of document.querySelectorAll('link[rel*="icon"]')) icon.remove();
  const link = document.createElement("link");
  link.rel = "shortcut icon";
  document.head.append(link);
  return link;
}

/**
 * Shows the image at `url` as the page's icon in the browser's tab, once the owner's effects run,
 * and again each time `url` changes. An empty or `undefined` `url` leaves the icon as it is, and so
 * does the owner's disposal: the last icon set stays.
 *
 * When it first sets an icon, and again once its own `<link>` has left the page, it replaces every
 * `<link>` whose `rel` holds `icon`, an `apple-touch-icon` among them, by one of its own. An icon
 * that other code adds later stays. It takes the `type` from the extension `ico`, `png`, `svg` or
 * `gif`. Of two calls on one page, the one whose `url` changed last shows. It does nothing on the
 * server.
 *
 * ```ts
 * createFavicon(() => (props.unread > 0 ? "/unread.svg" : "/icon.svg"));
 * ```
 */
export function createFavicon(url: MaybeAccessor<string | undefined>): void {
  const own: { link: HTMLLinkElement | undefined } = { link: undefined };
  createEffect(
    createMemo(() => access(url)),
    (current) => {
      if (!current) return;
      if (!own.link?.isConnected) own.link = pageIcon();
      const type = mimeTypeOf(current);
      if (type) own.link.type = type;
      else own.link.removeAttribute("type");
      own.link.setAttribute("href", current);
    },
  );
}
