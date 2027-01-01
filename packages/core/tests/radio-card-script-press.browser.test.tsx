import { render } from "@solidjs/web";
import { createSignal, flush } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";

const { Radio } = (await import("#/dist/index.js")) as typeof Library;

test("a card that the app's code presses, also after an arrow key, leaves what the app just wrote for the app's own flush", async () => {
  const seen: unknown[] = [];
  const [note, setNote] = createSignal("before");
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(
    () => (
      <>
        <p>{note()}</p>
        <Radio.Group
          defaultValue="a"
          onChange={() => seen.push(host.querySelector("p")?.textContent)}
        >
          {["a", "b", "c"].map((value) => (
            <Radio.Card value={value}>{value}</Radio.Card>
          ))}
        </Radio.Group>
      </>
    ),
    host,
  );
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const [first, , last] = host.querySelectorAll<HTMLButtonElement>('button[role="radio"]');
  first.focus();
  await userEvent.keyboard("{ArrowDown}");
  setNote("after");
  last.click();
  expect(seen).toEqual(["before", "before"]);
  flush();
  expect(last.getAttribute("aria-checked")).toBe("true");
  expect(host.querySelector("p")?.textContent).toBe("after");
});
