import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { clickForTheUser, isUserPress, landUserFocus } from "#/src/shown-value.ts";

const outsideEveryEvent = async () => {
  await new Promise((resolve) => setTimeout(resolve));
  expect(window.event).toBeUndefined();
};

function button(): HTMLButtonElement {
  const added = document.body.appendChild(document.createElement("button"));
  onTestFinished(() => added.remove());
  return added;
}

test("a click made for a key of the user counts as the user's in the element's own listener, and one a script makes does not", async () => {
  const [field, option] = [button(), button()];
  const wasTheUsers: boolean[] = [];
  option.addEventListener("click", () => wasTheUsers.push(isUserPress()));
  field.addEventListener("keydown", () => clickForTheUser(option));

  await outsideEveryEvent();
  clickForTheUser(option);
  expect(wasTheUsers, "from a script").toEqual([false]);

  field.focus();
  await userEvent.keyboard("a");
  expect(wasTheUsers, "for the key").toEqual([false, true]);
});

test("a click for the user that a disabled button swallows does not make a later click of a script the user's", async () => {
  const [field, option] = [button(), button()];
  const wasTheUsers: boolean[] = [];
  option.addEventListener("click", () => wasTheUsers.push(isUserPress()));
  field.addEventListener("keydown", () => clickForTheUser(option), { once: true });

  option.disabled = true;
  field.focus();
  await userEvent.keyboard("a");
  expect(wasTheUsers, "swallowed").toEqual([]);

  option.disabled = false;
  option.click();
  expect(wasTheUsers, "from a script").toEqual([false]);
});

function asksOnEvents(target: HTMLElement, names: readonly string[]) {
  const landed: [name: string, atOnce: boolean][] = [];
  const [asked, setAsked] = createSignal(0);
  const ask = (name: string) => {
    flush();
    const next = asked() + 1;
    setAsked(next);
    landUserFocus();
    landed.push([name, asked() === next]);
    flush();
  };
  for (const name of names) target.addEventListener(name, () => ask(name));
  return { ask, landed };
}

test("what the user's focus asks for lands at once as the focus comes and goes, and not for another event or a script's own", async () => {
  const field = button();
  const { ask, landed } = asksOnEvents(field, ["focus", "focusout", "keydown"]);

  await outsideEveryEvent();
  ask("no event");
  field.dispatchEvent(new FocusEvent("focus"));
  field.dispatchEvent(new FocusEvent("focusout"));
  expect(landed.splice(0), "from a script").toEqual([
    ["no event", false],
    ["focus", false],
    ["focusout", false],
  ]);

  field.focus();
  await userEvent.keyboard("a");
  field.blur();
  expect(landed, "from the browser").toEqual([
    ["focus", true],
    ["keydown", false],
    ["focusout", true],
  ]);
});
