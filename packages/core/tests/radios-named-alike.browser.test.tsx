import { render } from "@solidjs/web";
import { flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { undoEarlyPress } from "#/src/undo-early-press.ts";

const { Radio } = (await import("#/dist/index.js")) as typeof Library;
const { chooseByArrow } = await import("#/dist/radio-arrows.js");

function page(html: string): HTMLElement {
  const host = document.body.appendChild(document.createElement("div"));
  host.innerHTML = html;
  onTestFinished(() => host.remove());
  return host;
}

test.each([
  ["with no name", '<input type="radio"><input type="radio">'],
  [
    "of one name in two forms",
    '<form><input type="radio" name="tea"></form><form><input type="radio" name="tea"></form>',
  ],
])("undoing a press leaves another radio %s as the user left it", (_which, html) => {
  const [pressed, other] = page(html).querySelectorAll("input");
  pressed.checked = true;
  other.checked = true;
  undoEarlyPress(pressed);
  expect([pressed.checked, other.checked]).toEqual([false, true]);
});

test("a radio that shares its name with one of the page's own still tells its change", async () => {
  const host = page("");
  const heard: string[] = [];
  const dispose = render(
    () => (
      <>
        <input aria-label="Own" name="drink" type="radio" />
        <Radio label="Tea" name="drink" onChange={() => heard.push("tea")} />
      </>
    ),
    host,
  );
  onTestFinished(dispose);
  flush();
  await userEvent.click(host.querySelectorAll("input")[1]);
  expect(heard).toEqual(["tea"]);
});

test("an arrow key on a card its group does not know yet moves nothing when every other card is disabled", () => {
  const host = page('<button role="radio">New</button><button role="radio" disabled>Full</button>');
  const [card, full] = host.querySelectorAll("button");
  const errors: unknown[] = [];
  const pressed: unknown[] = [];
  card.addEventListener("keydown", (event) => {
    try {
      chooseByArrow(event as typeof event & { currentTarget: HTMLButtonElement }, {
        cards: () => [full],
        pressByKey: (reached) => pressed.push(reached),
      });
    } catch (error) {
      errors.push(error);
    }
  });
  card.focus();
  card.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", cancelable: true }));
  expect(errors).toEqual([]);
  expect(pressed).toEqual([]);
  expect(document.activeElement).toBe(card);
});

test.each(["<input type='checkbox'>", "<input type='checkbox' checked>"])(
  "undoing a press on %s puts the checkbox back as the page drew it",
  (html) => {
    const [pressed] = page(html).querySelectorAll("input");
    pressed.checked = !pressed.defaultChecked;
    undoEarlyPress(pressed);
    expect(pressed.checked).toBe(pressed.defaultChecked);
  },
);

test("undoing a press on a radio gives the choice back to the one the page drew as chosen, and one that lost it undoes nothing", () => {
  const [first, pressed] = page(
    '<input type="radio" name="tea" checked><input type="radio" name="tea">',
  ).querySelectorAll("input");
  const chosen = () => [first.checked, pressed.checked];
  pressed.checked = true;
  undoEarlyPress(first);
  expect(chosen()).toEqual([false, true]);
  undoEarlyPress(pressed);
  expect(chosen()).toEqual([true, false]);
});
