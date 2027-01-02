import { type JSX, render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Chip } = (await import("#/dist/index.js")) as typeof Library;
await linkLibraryStylesheets();

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

function mounted(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  return host;
}

const inputsIn = (host: Element) => [...host.querySelectorAll("input")];

const shownIn = (host: Element) =>
  [...host.querySelectorAll("label")]
    .filter((label) => label.querySelector("svg") !== null)
    .map((label) => label.textContent);

test("chips of type radio that share a name show one tick, and one the app holds off shows none again after a press", async () => {
  const host = mounted(() => (
    <form>
      <Chip type="radio" name="drink" value="tea" defaultChecked>
        Tea
      </Chip>
      <Chip type="radio" name="drink" value="coffee">
        Coffee
      </Chip>
      <Chip type="radio" name="drink" value="water" checked={false}>
        Water
      </Chip>
    </form>
  ));
  const [tea, coffee, water] = inputsIn(host);
  expect(shownIn(host), "at the start").toEqual(["Tea"]);
  await userEvent.click(coffee);
  await expect.poll(() => shownIn(host), { message: "Coffee pressed" }).toEqual(["Coffee"]);
  await userEvent.click(water);
  await expect.poll(() => shownIn(host), { message: "Water refused" }).toEqual([]);
  host.querySelector("form")?.reset();
  await expect.poll(() => shownIn(host), { message: "reset" }).toEqual(["Tea"]);
  expect([tea, coffee, water].map(({ checked }) => checked)).toEqual([true, false, false]);
});

test("the arrow keys move the choice of a group of one, Space turns a chip of several over, and a press on the edge reaches the chip", async () => {
  const chosen = vi.fn();
  const several = vi.fn();
  const host = mounted(() => (
    <>
      <Chip.Group aria-label="Drink" defaultValue="tea" onChange={chosen}>
        <Chip value="tea">Tea</Chip>
        <Chip value="coffee">Coffee</Chip>
      </Chip.Group>
      <Chip.Group aria-label="Sides" multiple defaultValue={["rice"]} onChange={several}>
        <Chip value="rice">Rice</Chip>
        <Chip value="soup">Soup</Chip>
      </Chip.Group>
    </>
  ));
  const [tea, coffee, , soup] = inputsIn(host);
  tea.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(coffee);
  expect(chosen).toHaveBeenLastCalledWith("coffee");
  await expect.poll(() => shownIn(host)).toEqual(["Coffee", "Rice"]);
  soup.focus();
  await userEvent.keyboard(" ");
  expect(several).toHaveBeenLastCalledWith(["rice", "soup"]);
  const { left, top, height } = host.querySelectorAll("label")[3].getBoundingClientRect();
  expect(document.elementFromPoint(left + 1, top + height / 2)).toBe(soup);
});

test("a group turns from one to several and back, and each way keeps what it held", async () => {
  const [multiple, setMultiple] = createSignal(false);
  const host = mounted(() => (
    <Chip.Group aria-label="Drink" multiple={multiple()}>
      <Chip value="tea">Tea</Chip>
      <Chip value="coffee">Coffee</Chip>
    </Chip.Group>
  ));
  const role = () => host.firstElementChild?.getAttribute("role");
  await userEvent.click(inputsIn(host)[1]);
  await expect.poll(() => shownIn(host)).toEqual(["Coffee"]);
  setMultiple(true);
  await expect.poll(role).toBe("group");
  await expect.poll(() => shownIn(host)).toEqual([]);
  for (const input of inputsIn(host)) await userEvent.click(input);
  await expect.poll(() => shownIn(host)).toEqual(["Tea", "Coffee"]);
  setMultiple(false);
  await expect.poll(role).toBe("radiogroup");
  await expect.poll(() => shownIn(host)).toEqual(["Coffee"]);
});

test("a group shows a value of the other shape, and stays as the app has it", async () => {
  const asked = vi.fn();
  const [multiple, setMultiple] = createSignal(true);
  const [held, setHeld] = createSignal<string | string[]>("tea");
  const host = mounted(() => (
    <Chip.Group aria-label="Drink" multiple={multiple()} value={held()} onChange={asked}>
      <Chip value="tea">Tea</Chip>
      <Chip value="coffee">Coffee</Chip>
    </Chip.Group>
  ));
  const press = async () => {
    await userEvent.click(inputsIn(host)[1]);
    await inTheNextTask();
  };
  expect(shownIn(host), "one value for several").toEqual(["Tea"]);
  await press();
  expect(asked).toHaveBeenLastCalledWith(["tea", "coffee"]);
  await expect.poll(() => shownIn(host), { message: "refused" }).toEqual(["Tea"]);
  setMultiple(false);
  setHeld(["tea"]);
  await expect.poll(() => shownIn(host), { message: "several values for one" }).toEqual([]);
  await press();
  expect(asked).toHaveBeenLastCalledWith("coffee");
  await expect.poll(() => shownIn(host), { message: "refused again" }).toEqual([]);
});

test("a press on the chip that is on turns it off when its onClick says so", async () => {
  const [held, setHeld] = createSignal<string | null>("tea");
  const asked = vi.fn((next: string) => setHeld(next));
  const host = mounted(() => (
    <Chip.Group aria-label="Drink" value={held()} onChange={asked}>
      <Chip value="tea" onClick={() => held() === "tea" && setHeld(null)}>
        Tea
      </Chip>
    </Chip.Group>
  ));
  await userEvent.click(inputsIn(host)[0]);
  await inTheNextTask();
  expect(shownIn(host)).toEqual([]);
  expect(asked).not.toHaveBeenCalled();
  await userEvent.click(inputsIn(host)[0]);
  await expect.poll(() => shownIn(host)).toEqual(["Tea"]);
});

test("a chip looks chosen by the flush of the press that chose it", () => {
  const host = mounted(() => <Chip>Tokyo</Chip>);
  host.querySelector("input")?.click();
  flush();
  expect(host.querySelector("label")?.dataset.checked).toBe("");
});

test("a space between the text of a chip and an element in it is kept", () => {
  const host = mounted(() => (
    <Chip>
      Fly to <b>Kyoto</b>
    </Chip>
  ));
  const text = host.querySelector("b")?.previousSibling as Text;
  const range = document.createRange();
  range.selectNode(text);
  const end = range.getBoundingClientRect().right;
  range.setEnd(text, text.data.trimEnd().length);
  expect(end - range.getBoundingClientRect().right).toBeGreaterThan(2);
});

test("a checked and a group's value that arrive later turn the chips on, with no diagnostic", async () => {
  const warned = [vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
  onTestFinished(() => {
    for (const spy of warned) spy.mockRestore();
  });
  const saved = Promise.withResolvers<boolean>();
  const host = mounted(() => {
    const agreed = createMemo(() => saved.promise);
    return (
      <Loading fallback="Loading">
        <Chip checked={agreed()}>Held</Chip>
        <Chip defaultChecked={agreed()}>Own</Chip>
        <Chip.Group aria-label="Drink" value={agreed() ? "tea" : null}>
          <Chip value="tea">Tea</Chip>
        </Chip.Group>
        <Chip.Group aria-label="Sides" multiple value={agreed() ? ["rice"] : []}>
          <Chip value="rice">Rice</Chip>
        </Chip.Group>
      </Loading>
    );
  });
  saved.resolve(true);
  await expect.poll(() => shownIn(host)).toEqual(["Held", "Own", "Tea", "Rice"]);
  await inTheNextTask();
  for (const spy of warned) expect(spy.mock.calls).toEqual([]);
});

test("a named chip of type checkbox that the app holds off is off again after a press", async () => {
  const host = mounted(() => (
    <Chip name="drink" checked={false}>
      Tea
    </Chip>
  ));
  const [tea] = inputsIn(host);
  tea.click();
  await inTheNextTask();
  expect([tea.checked, shownIn(host)]).toEqual([false, []]);
});

test("a group that turns to several while it holds null has nothing chosen, and a press chooses that chip alone", async () => {
  const asked = vi.fn();
  const [several, setSeveral] = createSignal(false);
  const host = mounted(() => (
    <Chip.Group aria-label="Sides" multiple={several()} value={null} onChange={asked}>
      <Chip value="rice">Rice</Chip>
      <Chip value="soup">Soup</Chip>
    </Chip.Group>
  ));
  setSeveral(true);
  flush();
  expect(shownIn(host)).toEqual([]);
  await userEvent.click(inputsIn(host)[0]);
  expect(asked.mock.calls).toEqual([[["rice"]]]);
});
