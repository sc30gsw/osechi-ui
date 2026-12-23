import { createDocumentTitle, createFavicon, createLogger } from "@osechi/primitives";
import { createSignal, Show } from "solid-js";
import { placeOnPage } from "#/src/section-order.ts";

const quietIcon = icon("#4b5563");
const unreadIcon = icon("#b91c1c");

function icon(color: string): string {
  const circle = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><circle cx="8" cy="8" r="8" fill="${color}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(circle)}`;
}

function Basket(props: { items: number }) {
  createLogger("Basket", () => [props.items]);
  return <p>The basket holds {props.items} items.</p>;
}

export function PageEffectsSection() {
  const [unread, setUnread] = createSignal<number | undefined>(undefined);
  const [items, setItems] = createSignal<number | undefined>(undefined);
  createDocumentTitle(() => {
    const count = unread();
    return count === undefined ? undefined : count > 0 ? `(${count}) Inbox` : "Inbox";
  });
  createFavicon(() => {
    const count = unread();
    return count === undefined ? undefined : count > 0 ? unreadIcon : quietIcon;
  });

  return (
    <section id="page-effects" aria-labelledby="page-effects-heading">
      <h2 id="page-effects-heading">Page effects</h2>
      <div role="group" aria-label="createDocumentTitle and createFavicon">
        <p>The tab of this page shows the unread messages in its title and its icon.</p>
        <button type="button" onClick={() => setUnread((count) => (count ?? 0) + 1)}>
          Receive a message
        </button>
        <button type="button" onClick={() => setUnread(0)}>
          Read them all
        </button>
        <p>Unread messages: {unread() ?? 0}</p>
      </div>
      <div role="group" aria-label="createLogger">
        <button type="button" onClick={() => setItems((count) => (count ?? 0) + 1)}>
          Add an item
        </button>
        <button type="button" onClick={() => setItems(undefined)}>
          Remove the basket
        </button>
        <Show when={items()}>{(count) => <Basket items={count()} />}</Show>
      </div>
    </section>
  );
}

placeOnPage(PageEffectsSection, 404);
